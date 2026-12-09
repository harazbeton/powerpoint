import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  FolderOpen,
  Mic,
  MicOff,
  Pause,
  Play,
  Save,
  Square,
  Trash2,
  Volume2,
  Video,
} from 'lucide-react';
import { PresentationSlide } from '../types/presentation';
import { SlideCanvas } from './SlideCanvas';
import { renderSlideToCanvas } from '../utils/slideCanvasRenderer';
import { saveLibraryBlob } from '../utils/libraryStorage';
import {
  DRIVE_FOLDER_NAME,
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  getDriveAccessToken,
  signInWithGoogleDrive,
  uploadBlobToDriveFolder,
} from '../utils/googleDrive';
import { fetchBlobLibrary, uploadFileToVercelBlob } from '../utils/vercelBlobLibrary';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AudioVideoStudioProps {
  slides: PresentationSlide[];
  currentIndex: number;
  onSelectIndex: (idx: number) => void;
  editionLabel: string;
  onOpenLibrary?: () => void;
}

type StudioSubMode = 'auto-player' | 'live-recorder';

const VOICES = [
  { id: 'Kore', label: 'صدای خانم (Kore)' },
  { id: 'Charon', label: 'صدای آقا (Charon)' },
  { id: 'Puck', label: 'صدای پویا (Puck)' },
  { id: 'Zephyr', label: 'صدای آرام (Zephyr)' },
];

export const AudioVideoStudio: React.FC<AudioVideoStudioProps> = ({
  slides,
  currentIndex,
  onSelectIndex,
  editionLabel,
  onOpenLibrary,
}) => {
  const [subMode, setSubMode] = useState<StudioSubMode>('auto-player');
  const [voiceName, setVoiceName] = useState<string>('Kore');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);

  // Audio playback state
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const autoAdvanceRef = useRef<boolean>(autoAdvance);
  autoAdvanceRef.current = autoAdvance;

  // Auto-narrated WebM video export state
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
  const [videoGenProgress, setVideoGenProgress] = useState<string>('');
  const cancelVideoGenRef = useRef<boolean>(false);

  // Live presenter recorder state
  const [useMic, setUseMic] = useState<boolean>(true);
  const [useCam, setUseCam] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedVideoBlob, setRecordedVideoBlob] = useState<Blob | null>(null);
  const [isSavingRecording, setIsSavingRecording] = useState<boolean>(false);
  const [recordingSavedNotice, setRecordingSavedNotice] = useState<string | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);

  const currentSlide = slides[currentIndex] || slides[0];

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setIsLoadingAudio(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stopAudio]);

  const fetchSlideAudioUrl = useCallback(
    async (slide: PresentationSlide, voice: string): Promise<string> => {
      const cacheKey = `${slide.id}:${voice}`;
      const cached = audioCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: slide.speakerNotes,
          voiceName: voice,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'خطا در تولید صوت اسلاید');
      }

      const byteChars = atob(data.audioBase64);
      const byteNums = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([byteNums], { type: data.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      audioCacheRef.current.set(cacheKey, url);
      return url;
    },
    []
  );

  const playSlideAtIndex = useCallback(
    async (idx: number) => {
      const targetSlide = slides[idx];
      if (!targetSlide) return;

      stopAudio();
      setAudioError(null);
      setIsLoadingAudio(true);

      try {
        const audioUrl = await fetchSlideAudioUrl(targetSlide, voiceName);
        const audio = new Audio(audioUrl);
        audio.playbackRate = playbackRate;
        audioElRef.current = audio;

        audio.onended = () => {
          setIsPlayingAudio(false);
          if (autoAdvanceRef.current && idx < slides.length - 1) {
            const nextIdx = idx + 1;
            onSelectIndex(nextIdx);
            void playSlideAtIndex(nextIdx);
          }
        };

        audio.onerror = () => {
          setIsPlayingAudio(false);
          setAudioError('پخش فایل صوتی با خطا مواجه شد.');
        };

        setIsLoadingAudio(false);
        setIsPlayingAudio(true);
        await audio.play();
      } catch (err) {
        setIsLoadingAudio(false);
        setIsPlayingAudio(false);
        setAudioError(
          err instanceof Error ? err.message : 'خطا در دریافت صوت از سرور.'
        );
      }
    },
    [fetchSlideAudioUrl, onSelectIndex, playbackRate, slides, stopAudio, voiceName]
  );

  const handleTogglePlay = () => {
    if (isPlayingAudio) {
      stopAudio();
    } else {
      void playSlideAtIndex(currentIndex);
    }
  };

  const handleDownloadSlideWav = async () => {
    setAudioError(null);
    setIsLoadingAudio(true);
    try {
      const url = await fetchSlideAudioUrl(currentSlide, voiceName);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Slide_${currentSlide.number}_Audio.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'خطا در دانلود فایل صوتی');
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handleBrowserFallbackSpeech = () => {
    if (!('speechSynthesis' in window)) {
      setAudioError('مرورگر شما از خواندن متن پشتیبانی نمی‌کند.');
      return;
    }
    stopAudio();
    setAudioError(null);
    const utter = new SpeechSynthesisUtterance(currentSlide.speakerNotes);
    utter.lang = 'fa-IR';
    utter.rate = playbackRate;
    utter.onend = () => setIsPlayingAudio(false);
    setIsPlayingAudio(true);
    window.speechSynthesis.speak(utter);
  };

  // Auto-Narrated WebM Video Generator (Canvas + Gemini TTS AudioContext -> WebM file)
  const handleGenerateVideoFromSlides = async (startFromBeginning: boolean) => {
    stopAudio();
    setAudioError(null);
    cancelVideoGenRef.current = false;
    setIsGeneratingVideo(true);

    const startIdx = startFromBeginning ? 0 : currentIndex;
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsGeneratingVideo(false);
      setAudioError('امکان ایجاد بوم ویدئویی در مرورگر وجود ندارد.');
      return;
    }

    let audioCtx: AudioContext | null = null;
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      const canvasStream = canvas.captureStream(24);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';
      const recorder = new MediaRecorder(combinedStream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };
      });

      recorder.start(250);

      for (let i = startIdx; i < slides.length; i++) {
        if (cancelVideoGenRef.current) break;
        const slide = slides[i];
        onSelectIndex(i);
        setVideoGenProgress(`در حال تولید ویدئوی اسلاید ${slide.number} از ${slides.length}...`);

        renderSlideToCanvas(ctx, slide, {
          editionLabel,
          totalSlides: slides.length,
          subtitleText: showSubtitles ? slide.speakerNotes : undefined,
        });

        try {
          const wavUrl = await fetchSlideAudioUrl(slide, voiceName);
          const arrayBuf = await (await fetch(wavUrl)).arrayBuffer();
          const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
          const source = audioCtx.createBufferSource();
          source.buffer = audioBuf;
          source.playbackRate.value = playbackRate;
          source.connect(dest);

          await new Promise<void>((resolve) => {
            source.onended = () => resolve();
            source.start();
            // Redraw intermittently so MediaRecorder keeps crisp frames
            const frameTimer = window.setInterval(() => {
              if (cancelVideoGenRef.current) {
                source.stop();
                clearInterval(frameTimer);
                resolve();
                return;
              }
              renderSlideToCanvas(ctx, slide, {
                editionLabel,
                totalSlides: slides.length,
                subtitleText: showSubtitles ? slide.speakerNotes : undefined,
              });
            }, 500);
            source.addEventListener('ended', () => clearInterval(frameTimer), { once: true });
          });
        } catch {
          // If slide audio fails (e.g. quota), still keep slide visible for 3s
          await new Promise((r) => setTimeout(r, 3000));
        }
      }

      recorder.stop();
      const videoBlob = await recordingDone;
      if (videoBlob.size > 0) {
        if (recordedVideoUrl) URL.revokeObjectURL(recordedVideoUrl);
        const url = URL.createObjectURL(videoBlob);
        setRecordedVideoBlob(videoBlob);
        setRecordedVideoUrl(url);
        setRecordingSavedNotice(null);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Presentation_Video_${slides.length}_Slides.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      setAudioError(
        err instanceof Error ? err.message : 'ساخت ویدئوی ارائه با خطا مواجه شد.'
      );
    } finally {
      if (audioCtx) await audioCtx.close();
      setIsGeneratingVideo(false);
      setVideoGenProgress('');
    }
  };

  // Live Presenter Recording loop (slides + mic + optional webcam PiP)
  useEffect(() => {
    if (subMode !== 'live-recorder') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let active = true;
    const drawLoop = () => {
      if (!active) return;
      renderSlideToCanvas(ctx, currentSlide, {
        editionLabel,
        totalSlides: slides.length,
        subtitleText: showSubtitles ? currentSlide.speakerNotes : undefined,
        webcamVideo: useCam ? webcamVideoRef.current : null,
      });
      rafRef.current = requestAnimationFrame(drawLoop);
    };
    drawLoop();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [subMode, currentSlide, editionLabel, slides.length, showSubtitles, useCam]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const startLiveRecording = async () => {
    setRecorderError(null);
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(null);
    setRecordedVideoBlob(null);
    setRecordingSavedNotice(null);
    setRecordingSeconds(0);
    recordedChunksRef.current = [];

    try {
      const constraints: MediaStreamConstraints = {
        audio: useMic,
        video: useCam ? { width: 480, height: 480, facingMode: 'user' } : false,
      };

      let userStream: MediaStream | null = null;
      if (useMic || useCam) {
        userStream = await navigator.mediaDevices.getUserMedia(constraints);
        mediaStreamRef.current = userStream;
        if (useCam && webcamVideoRef.current) {
          webcamVideoRef.current.srcObject = userStream;
          await webcamVideoRef.current.play();
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) throw new Error('بوم ویدئو آماده نیست.');
      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (userStream) {
        tracks.push(...userStream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';
      const recorder = new MediaRecorder(combined, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedVideoBlob(blob);
        setRecordedVideoUrl(url);
        setRecordingSavedNotice(null);
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
      };

      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      setRecorderError(
        err instanceof Error
          ? `دسترسی به میکروفون یا دوربین برقرار نشد: ${err.message}`
          : 'خطا در شروع ضبط ویدئو.'
      );
    }
  };

  const stopLiveRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleDeleteRecordedVideo = () => {
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(null);
    setRecordedVideoBlob(null);
    setRecordingSavedNotice(null);
    setRecordingSeconds(0);
  };

  const handleSaveRecordedVideoToLibrary = async () => {
    if (!recordedVideoBlob || isSavingRecording) return;
    setIsSavingRecording(true);
    setRecorderError(null);
    try {
      const now = new Date();
      const stamp = `${now.getHours().toString().padStart(2, '0')}-${now
        .getMinutes()
        .toString()
        .padStart(2, '0')}`;
      const fileName = `ضبط-ارائه-کلاسی-${slides.length}-اسلاید-${stamp}.webm`;
      await saveLibraryBlob(recordedVideoBlob, fileName, 'video/webm');

      let savedToBlob = false;
      try {
        const status = await fetchBlobLibrary();
        if (status.configured) {
          await uploadFileToVercelBlob(recordedVideoBlob, fileName, 'video/webm');
          savedToBlob = true;
        }
      } catch {
        // Keep local IndexedDB save intact if Vercel Blob upload fails
      }

      const token = getDriveAccessToken();
      if (token) {
        await uploadBlobToDriveFolder(token, recordedVideoBlob, fileName, 'video/webm');
        setRecordingSavedNotice(
          savedToBlob
            ? `فایل «${fileName}» در کتابخانه، Vercel Blob (library.json) و پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ذخیره شد.`
            : `فایل «${fileName}» در کتابخانه و پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ذخیره شد.`
        );
      } else {
        setRecordingSavedNotice(
          savedToBlob
            ? `فایل «${fileName}» در کتابخانه فایل‌ها و فضای ابری Vercel Blob (library.json) ذخیره شد.`
            : `فایل «${fileName}» در کتابخانه فایل‌ها ذخیره شد (برای ذخیره در گوگل درایو، از کتابخانه یا دکمه زیر وارد گوگل شوید).`
        );
      }
    } catch (err) {
      setRecorderError(
        err instanceof Error ? err.message : 'ذخیره فایل ویدئویی در کتابخانه با خطا مواجه شد.'
      );
    } finally {
      setIsSavingRecording(false);
    }
  };

  const handleConnectDriveAndSave = async () => {
    if (!recordedVideoBlob || isSavingRecording) return;
    setIsSavingRecording(true);
    setRecorderError(null);
    try {
      const { accessToken } = await signInWithGoogleDrive();
      const now = new Date();
      const stamp = `${now.getHours().toString().padStart(2, '0')}-${now
        .getMinutes()
        .toString()
        .padStart(2, '0')}`;
      const fileName = `ضبط-ارائه-کلاسی-${slides.length}-اسلاید-${stamp}.webm`;
      await uploadBlobToDriveFolder(accessToken, recordedVideoBlob, fileName, 'video/webm');
      setRecordingSavedNotice(
        `فایل «${fileName}» در پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو نیز ذخیره شد.`
      );
    } catch (err) {
      setRecorderError(
        err instanceof Error ? err.message : 'اتصال و ذخیره فایل در گوگل درایو ناموفق بود.'
      );
    } finally {
      setIsSavingRecording(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const recordedVideoCard = recordedVideoUrl ? (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900">پیش‌نمایش ویدئوی تولیدشده</h4>
        {recordedVideoBlob && (
          <span className="text-[11px] text-slate-500 tabular-nums">
            {(recordedVideoBlob.size / (1024 * 1024)).toFixed(1)} مگابایت
          </span>
        )}
      </div>
      <video
        src={recordedVideoUrl}
        controls
        playsInline
        className="w-full aspect-video rounded-lg bg-black border border-slate-200"
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleSaveRecordedVideoToLibrary()}
          disabled={isSavingRecording || !recordedVideoBlob}
          className="min-h-[40px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSavingRecording ? 'در حال ذخیره...' : 'ذخیره در کتابخانه'}</span>
        </button>

        <button
          type="button"
          onClick={handleDeleteRecordedVideo}
          className="min-h-[40px] px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>حذف ویدئو</span>
        </button>
      </div>

      <a
        href={recordedVideoUrl}
        download={`Class_Presentation_Recording_${slides.length}_Slides.webm`}
        className="w-full min-h-[42px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
      >
        <Download className="w-4 h-4" />
        <span>دانلود فایل ویدئویی (.webm)</span>
      </a>

      {recordingSavedNotice && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-900 space-y-2">
          <div>{recordingSavedNotice}</div>
          {!getDriveAccessToken() && (
            <div className="pt-1">
              <GoogleSignInButton
                onClick={() => void handleConnectDriveAndSave()}
                disabled={isSavingRecording}
                label="ذخیره در گوگل درایو (Sign in with Google)"
              />
            </div>
          )}
          {onOpenLibrary && (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="w-full min-h-[34px] rounded-md bg-white border border-teal-300 hover:bg-teal-100 text-teal-900 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>مشاهده در کتابخانه فایل‌ها</span>
            </button>
          )}
        </div>
      )}

      {subMode === 'auto-player' && recorderError && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-900 space-y-1.5 leading-relaxed">
          <div>{recorderError}</div>
          {recorderError.includes('auth/unauthorized-domain') && (
            <a
              href={FIREBASE_AUTHORIZED_DOMAINS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-bold text-teal-800 underline hover:text-teal-950"
            >
              باز کردن تنظیمات Authorized domains در Firebase Console
            </a>
          )}
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubMode('auto-player')}
            className={`px-3 min-h-[42px] text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              subMode === 'auto-player'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Volume2 className="w-4 h-4 text-teal-700" />
            <span>ارائه صوتی و ویدئویی خودکار</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('live-recorder')}
            className={`px-3 min-h-[42px] text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              subMode === 'live-recorder'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-4 h-4 text-rose-700" />
            <span>ضبط ویدئو با صدا و دوربین</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          اسلاید فعلی: <strong className="text-slate-900">{currentSlide.number}</strong> از {slides.length}
        </div>
      </div>

      {subMode === 'auto-player' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Player Stage */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="relative w-full md:aspect-video rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <SlideCanvas
                slide={currentSlide}
                totalSlides={slides.length}
                editionLabel={editionLabel}
              />
              {showSubtitles && currentSlide.layout !== 'blank' && (
                <div className="bg-slate-950/90 text-slate-100 px-4 py-2.5 text-xs sm:text-sm leading-relaxed border-t border-slate-800 md:absolute md:bottom-0 md:left-0 md:right-0">
                  {currentSlide.speakerNotes}
                </div>
              )}
            </div>

            {/* Audio Transport Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
                  disabled={currentIndex === 0}
                  className="min-h-[42px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>قبلی</span>
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={isLoadingAudio}
                  className="min-h-[42px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>
                    {isLoadingAudio
                      ? 'در حال تولید صوت...'
                      : isPlayingAudio
                      ? 'توقف صوت'
                      : 'پخش صوتی اسلاید'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectIndex(Math.min(slides.length - 1, currentIndex + 1))}
                  disabled={currentIndex === slides.length - 1}
                  className="min-h-[42px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <span>بعدی</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSlideWav}
                  disabled={isLoadingAudio}
                  className="min-h-[42px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود صوت اسلاید (.wav)</span>
                </button>
              </div>
            </div>

            {audioError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900">
                <span>{audioError}</span>
                <button
                  type="button"
                  onClick={handleBrowserFallbackSpeech}
                  className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-900 font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  پخش با صدای مرورگر
                </button>
              </div>
            )}
          </div>

          {/* Right Settings & Auto-Video Export Panel */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
                تنظیمات صدای هوشمند فارسی
              </h3>

              <div className="space-y-1.5">
                <label htmlFor="voice-select" className="block text-xs font-semibold text-slate-700">
                  انتخاب گوینده
                </label>
                <select
                  id="voice-select"
                  value={voiceName}
                  onChange={(e) => {
                    stopAudio();
                    setVoiceName(e.target.value);
                  }}
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">سرعت بیان</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0.9, 1, 1.15].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPlaybackRate(r)}
                      className={`min-h-[38px] rounded-lg text-xs font-scientific font-semibold cursor-pointer ${
                        playbackRate === r
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer min-h-[36px]">
                  <span>رفتن خودکار به اسلاید بعدی پس از پایان صوت</span>
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer min-h-[36px]">
                  <span>نمایش زیرنویس متن سخنرانی</span>
                  <input
                    type="checkbox"
                    checked={showSubtitles}
                    onChange={(e) => setShowSubtitles(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                </label>
              </div>
            </div>

            {/* Auto-Video Export Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-teal-700" />
                <h3 className="text-sm font-bold text-slate-900">ساخت ویدئوی ارائه (.webm)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                اسلایدها را همراه با صدای گوینده هوشمند و زیرنویس فارسی به صورت یک فایل ویدئویی HD خروجی بگیرید.
              </p>

              {isGeneratingVideo ? (
                <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-xs font-semibold text-teal-800">{videoGenProgress}</div>
                  <button
                    type="button"
                    onClick={() => {
                      cancelVideoGenRef.current = true;
                    }}
                    className="w-full min-h-[40px] rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    توقف و ذخیره بخش ضبط‌شده
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => void handleGenerateVideoFromSlides(true)}
                    className="w-full min-h-[42px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    <span>تولید ویدئوی کامل از اسلاید ۱</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGenerateVideoFromSlides(false)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    تولید ویدئو از اسلاید فعلی ({currentSlide.number}) تا پایان
                  </button>
                </div>
              )}
            </div>
            {recordedVideoCard}
          </div>
        </div>
      ) : (
        /* Live Presenter Video Recorder (Slides + Mic + Optional Webcam PiP) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Hidden video element feeding webcam stream into canvas */}
            <video ref={webcamVideoRef} muted playsInline className="hidden" />

            <div className="w-full aspect-video rounded-xl border border-slate-200 bg-slate-900 overflow-hidden shadow-sm">
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="w-full h-full object-contain"
              />
            </div>

            {/* Live Slide Navigation & Teleprompter */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
                    disabled={currentIndex === 0}
                    className="min-h-[42px] px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>اسلاید قبلی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectIndex(Math.min(slides.length - 1, currentIndex + 1))}
                    disabled={currentIndex === slides.length - 1}
                    className="min-h-[42px] px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <span>اسلاید بعدی</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <span className="text-xs text-slate-500 tabular-nums">
                  متن راهنمای گوینده (اسلاید {currentSlide.number})
                </span>
              </div>

              <p className="text-sm text-slate-800 leading-8 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {currentSlide.speakerNotes}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
                ضبط ویدئوی ارائه کلاسی
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isRecording}
                  onClick={() => setUseMic((v) => !v)}
                  className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    useMic
                      ? 'bg-teal-50 border-teal-300 text-teal-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {useMic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  <span>{useMic ? 'میکروفون روشن' : 'میکروفون خاموش'}</span>
                </button>

                <button
                  type="button"
                  disabled={isRecording}
                  onClick={() => setUseCam((v) => !v)}
                  className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    useCam
                      ? 'bg-blue-50 border-blue-300 text-blue-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {useCam ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
                  <span>{useCam ? 'دوربین روشن' : 'دوربین خاموش'}</span>
                </button>
              </div>

              {isRecording ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5 text-xs font-bold text-rose-900">
                    <span>در حال ضبط ویدئو...</span>
                    <span className="font-scientific tabular-nums">{formatTimer(recordingSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={stopLiveRecording}
                    className="w-full min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4" />
                    <span>توقف ضبط و آماده‌سازی فایل</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void startLiveRecording()}
                  className="w-full min-h-[44px] rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>شروع ضبط ویدئوی ارائه</span>
                </button>
              )}

              {recorderError && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-900 space-y-1.5 leading-relaxed">
                  <div>{recorderError}</div>
                  {recorderError.includes('auth/unauthorized-domain') && (
                    <a
                      href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-bold text-teal-800 underline hover:text-teal-950"
                    >
                      باز کردن تنظیمات Authorized domains در Firebase Console
                    </a>
                  )}
                </div>
              )}
            </div>

            {recordedVideoCard}
          </div>
        </div>
      )}
    </div>
  );
};
