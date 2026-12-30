import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Image as ImageIcon,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { CircuitComponent, SdMediaItem } from '../../engine/types';
import {
  convertImageFileToOledMedia,
  deleteAudioBlob,
  formatSdFileSize,
  loadAudioBlob,
  saveAudioBlob,
  sliceTextLinesForOled,
} from '../../utils/mediaStorage';

interface MediaInspectorPanelProps {
  component: CircuitComponent;
  allComponents: CircuitComponent[];
  isSimulating: boolean;
  updateProps: (id: string, patch: Partial<CircuitComponent['properties']>, recordHistory?: boolean) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const MediaInspectorPanel: React.FC<MediaInspectorPanelProps> = ({
  component,
  allComponents,
  isSimulating,
  updateProps,
  onNotify,
}) => {
  const { id, type, properties } = component;

  // ===== MICROPHONE STATE =====
  const [micError, setMicError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [liveLevel, setLiveLevel] = useState(0);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [lastClipUrl, setLastClipUrl] = useState<string | null>(null);
  const [lastClipBlobId, setLastClipBlobId] = useState<string | null>(null);
  const [lastClipBytes, setLastClipBytes] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);

  // ===== SD CARD STATE =====
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [pasteTitle, setPasteTitle] = useState('ghi_chu.txt');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (lastClipUrl) URL.revokeObjectURL(lastClipUrl);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, []);

  const sdCards = allComponents.filter((c) => c.type === 'sd_card');
  const oleds = allComponents.filter((c) => c.type === 'oled_ssd1306');

  const stopRecording = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsRecording(false);
    setLiveLevel(0);
    updateProps(id, { micRecording: false, micLevel: 0 }, false);
  };

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Trình duyệt hiện tại không hỗ trợ thu âm trực tiếp (cần HTTPS hoặc localhost).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      // Đo mức âm lượng trực tiếp bằng Web Audio AnalyserNode
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = AudioCtx ? new AudioCtx() : null;
      if (audioCtx) {
        const src = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.min(1, Math.sqrt(sum / data.length) * 3.5);
          setLiveLevel(rms);
          updateProps(id, { micLevel: Number(rms.toFixed(2)), micRecording: true }, false);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      startTimeRef.current = Date.now();
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)));
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        const blobId = `aud_${Date.now()}`;
        const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        await saveAudioBlob(blobId, blob);
        if (lastClipUrl) URL.revokeObjectURL(lastClipUrl);
        setLastClipUrl(URL.createObjectURL(blob));
        setLastClipBlobId(blobId);
        setLastClipBytes(blob.size);
        setRecordSeconds(dur);
        if (audioCtx) {
          audioCtx.close().catch(() => undefined);
        }

        // Tự động lưu bản ghi vào thẻ nhớ SD đầu tiên nếu có trên bản vẽ
        if (sdCards.length > 0) {
          const card = sdCards[0];
          const existing = card.properties.sdMediaItems ?? [];
          const item: SdMediaItem = {
            id: blobId,
            name: `ghi_am_${new Date().toTimeString().slice(0, 8).replace(/:/g, '-')}.webm`,
            kind: 'audio',
            createdAt: Date.now(),
            durationSec: dur,
            sizeBytes: blob.size,
            audioBlobId: blobId,
          };
          updateProps(card.id, {
            sdMediaItems: [item, ...existing],
            sdSelectedId: item.id,
          });
          onNotify(`Đã lưu bản ghi (${dur}s) vào thẻ nhớ "${card.properties.label || card.id}"!`, 'success');
        } else {
          onNotify(`Đã thu xong (${dur}s). Hãy thêm linh kiện Thẻ nhớ SD để lưu giữ lâu dài!`, 'info');
        }
      };

      recorder.start();
      setIsRecording(true);
      updateProps(id, { micRecording: true }, false);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Bạn chưa cấp quyền Micro cho trình duyệt. Hãy bật quyền Micro trên thanh địa chỉ!'
          : 'Không truy cập được Micro thiết bị (kiểm tra thiết bị thu âm hoặc HTTPS).';
      setMicError(msg);
      setIsRecording(false);
    }
  };

  if (type === 'microphone') {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
          <span className="flex items-center gap-1.5">
            <Mic className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Thu âm Micro thiết bị
          </span>
          <span className="font-mono text-[10.5px] text-slate-500">
            {isRecording ? `REC ${recordSeconds}s` : 'Sẵn sàng'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold text-white cursor-pointer ${
              isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isRecording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-3.5 w-3.5" />}
            <span>{isRecording ? 'Dừng thu âm' : 'Bắt đầu thu từ Micro'}</span>
          </button>
        </div>

        {/* Thanh mức âm lượng trực tiếp */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-300">
            <span>Mức tín hiệu Micro (mô phỏng / thực)</span>
            <span className="font-mono tabular-nums">{Math.round((isRecording ? liveLevel : properties.micLevel ?? 0) * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-75 ${isRecording ? 'bg-red-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.round(Math.min(1, isRecording ? liveLevel : properties.micLevel ?? 0) * 100)}%` }}
            />
          </div>
          {!isRecording && (
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round((properties.micLevel ?? 0) * 100)}
              onChange={(e) => updateProps(id, { micLevel: Number(e.target.value) / 100 }, false)}
              className="w-full accent-emerald-600"
              aria-label="Mức tín hiệu mô phỏng Micro"
            />
          )}
        </div>

        {micError && (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-1.5 text-[10.5px] leading-snug text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            {micError}
          </p>
        )}

        {lastClipUrl && (
          <div className="space-y-1 rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
              Bản ghi mới nhất ({recordSeconds}s · {formatSdFileSize(lastClipBytes)})
            </p>
            <audio controls src={lastClipUrl} className="h-8 w-full" />
            {lastClipBlobId && sdCards.length === 0 && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400">
                Thêm linh kiện <strong>Thẻ nhớ microSD</strong> để lưu trữ âm thanh này.
              </p>
            )}
          </div>
        )}

        {!isSimulating && (
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Mẹo: Nhấn <strong>Bắt đầu</strong> mô phỏng và cấp nguồn VCC–GND cho Micro để xuất áp tín hiệu ở chân <code>OUT</code>.
          </p>
        )}
      </div>
    );
  }

  if (type === 'sd_card') {
    const items = properties.sdMediaItems ?? [];
    const selectedId = properties.sdSelectedId ?? items[0]?.id;
    const selectedItem = items.find((it) => it.id === selectedId) ?? null;

    const addItem = (item: SdMediaItem) => {
      updateProps(id, {
        sdMediaItems: [item, ...items],
        sdSelectedId: item.id,
        sdScrollLine: 0,
      });
    };

    const handleUploadText = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        addItem({
          id: `txt_${Date.now()}`,
          name: file.name,
          kind: 'text',
          createdAt: Date.now(),
          textContent: text,
          sizeBytes: file.size,
        });
        onNotify(`Đã chép "${file.name}" vào thẻ nhớ SD.`, 'success');
      } catch {
        onNotify('Không đọc được tệp văn bản.', 'error');
      } finally {
        e.target.value = '';
      }
    };

    const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { bitmap32x16, previewDataUrl } = await convertImageFileToOledMedia(file);
        addItem({
          id: `img_${Date.now()}`,
          name: file.name,
          kind: 'image',
          createdAt: Date.now(),
          bitmap32x16,
          previewDataUrl,
          sizeBytes: file.size,
        });
        onNotify(`Đã chuyển ảnh "${file.name}" sang bitmap OLED 32×16 trên thẻ nhớ!`, 'success');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Không xử lý được ảnh.', 'error');
      } finally {
        e.target.value = '';
      }
    };

    const handleAddPastedText = () => {
      const cleaned = pasteText.trim();
      if (!cleaned) return;
      addItem({
        id: `txt_${Date.now()}`,
        name: pasteTitle.trim() || 'ghi_chu.txt',
        kind: 'text',
        createdAt: Date.now(),
        textContent: cleaned,
        sizeBytes: new Blob([cleaned]).size,
      });
      setPasteText('');
      onNotify('Đã lưu tệp văn bản vào thẻ nhớ SD!', 'success');
    };

    const handlePushToOled = (item: SdMediaItem) => {
      if (oleds.length === 0) {
        onNotify('Hãy kéo thêm Màn hình OLED SSD1306 ra vùng vẽ để hiển thị!', 'info');
        return;
      }
      const targetOled = oleds[0];
      if (item.kind === 'image' && item.bitmap32x16) {
        updateProps(targetOled.id, { oledBitmap: item.bitmap32x16, displayText: item.name.slice(0, 16) });
        onNotify(`Đã gửi ảnh "${item.name}" sang OLED (hãy cấp nguồn VCC–GND cho OLED).`, 'success');
      } else if (item.kind === 'text' && item.textContent !== undefined) {
        const { visibleLines } = sliceTextLinesForOled(item.textContent, 0, 4, 18);
        updateProps(targetOled.id, {
          oledBitmap: undefined,
          displayText: visibleLines.join('\n') || item.name.slice(0, 16),
        });
        updateProps(id, { sdSelectedId: item.id, sdScrollLine: 0 }, false);
        onNotify(`Đang xem "${item.name}" trên OLED (nhấn ▲/▼ để cuộn dòng).`, 'success');
      }
    };

    const handlePlayAudio = async (item: SdMediaItem) => {
      if (!item.audioBlobId) return;
      const blob = await loadAudioBlob(item.audioBlobId);
      if (!blob) {
        onNotify('Không tìm thấy dữ liệu âm thanh trong bộ nhớ cục bộ.', 'error');
        return;
      }
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(URL.createObjectURL(blob));
      setPlayingAudioId(item.id);
    };

    const handleDownloadAudio = async (item: SdMediaItem) => {
      if (!item.audioBlobId) return;
      const blob = await loadAudioBlob(item.audioBlobId);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleDeleteItem = async (item: SdMediaItem) => {
      if (item.audioBlobId) await deleteAudioBlob(item.audioBlobId);
      const next = items.filter((it) => it.id !== item.id);
      updateProps(id, {
        sdMediaItems: next,
        sdSelectedId: selectedId === item.id ? next[0]?.id : selectedId,
      });
    };

    return (
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
          <span>Thẻ nhớ microSD ({items.length} tệp)</span>
          <span className="font-mono text-[10px] text-slate-500">
            {formatSdFileSize(items.reduce((acc, it) => acc + (it.sizeBytes ?? 0), 0))}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => textInputRef.current?.click()}
            className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            <span>Chép file chữ</span>
          </button>
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            <ImageIcon className="h-3 w-3" />
            <span>Chép ảnh OLED</span>
          </button>
        </div>
        <input ref={textInputRef} type="file" accept=".txt,.md,.csv,.json,text/plain" onChange={handleUploadText} className="hidden" />
        <input ref={imageInputRef} type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />

        {/* Nhập nhanh văn bản trực tiếp vào thẻ nhớ */}
        <div className="space-y-1 rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900">
          <input
            type="text"
            value={pasteTitle}
            onChange={(e) => setPasteTitle(e.target.value)}
            placeholder="Tên tệp (VD: thong_bao.txt)"
            className="w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[10.5px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={2}
            placeholder="Dán hoặc gõ nội dung để đọc trên màn hình OLED..."
            className="w-full resize-none rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10.5px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleAddPastedText}
            className="w-full rounded bg-indigo-600 py-1 text-[10.5px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Lưu văn bản vào thẻ nhớ
          </button>
        </div>

        {/* Danh sách tệp trên thẻ nhớ */}
        {items.length === 0 ? (
          <p className="text-center text-[10.5px] text-slate-500 dark:text-slate-400">
            Thẻ trống — hãy thu âm bằng Micro, chép file chữ hoặc ảnh lên đây.
          </p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
            {items.map((item) => {
              const active = item.id === selectedId;
              return (
                <div
                  key={item.id}
                  onClick={() => updateProps(id, { sdSelectedId: item.id, sdScrollLine: 0 }, false)}
                  className={`rounded-md border p-1.5 text-[10.5px] cursor-pointer ${
                    active
                      ? 'border-indigo-500 bg-white shadow-sm dark:bg-slate-900'
                      : 'border-slate-200/80 bg-white/60 dark:border-slate-800 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex min-w-0 items-center gap-1 font-medium text-slate-800 dark:text-slate-100">
                      {item.kind === 'audio' ? (
                        <Volume2 className="h-3 w-3 shrink-0 text-emerald-600" />
                      ) : item.kind === 'image' ? (
                        <ImageIcon className="h-3 w-3 shrink-0 text-sky-600" />
                      ) : (
                        <FileText className="h-3 w-3 shrink-0 text-amber-600" />
                      )}
                      <span className="truncate font-mono">{item.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteItem(item);
                      }}
                      className="text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label={`Xóa ${item.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  {item.kind === 'image' && item.previewDataUrl && (
                    <img
                      src={item.previewDataUrl}
                      alt={item.name}
                      className="mt-1 h-10 w-20 rounded border border-slate-700 object-contain bg-slate-950"
                    />
                  )}

                  <div className="mt-1 flex items-center gap-1">
                    {item.kind === 'audio' ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handlePlayAudio(item);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white cursor-pointer"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Nghe ({item.durationSec ?? 0}s)
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDownloadAudio(item);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <Download className="h-2.5 w-2.5" />
                          Tải
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePushToOled(item);
                        }}
                        className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-sky-700 cursor-pointer"
                      >
                        Hiện lên OLED
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cuộn văn bản nếu đang chọn tệp text */}
        {selectedItem?.kind === 'text' && selectedItem.textContent && (() => {
          const { allLines, clampedScroll } = sliceTextLinesForOled(
            selectedItem.textContent,
            properties.sdScrollLine ?? 0,
            4,
            18
          );
          if (allLines.length <= 4) return null;
          const handleScroll = (nextLine: number) => {
            const next = sliceTextLinesForOled(selectedItem.textContent ?? '', nextLine, 4, 18);
            updateProps(id, { sdScrollLine: next.clampedScroll }, false);
            if (oleds.length > 0) {
              updateProps(
                oleds[0].id,
                { oledBitmap: undefined, displayText: next.visibleLines.join('\n') },
                false
              );
            }
          };
          return (
            <div className="flex items-center justify-between rounded bg-white px-2 py-1 text-[10.5px] dark:bg-slate-900">
              <span className="font-mono text-slate-500">
                Dòng {clampedScroll + 1}/{allLines.length}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleScroll(Math.max(0, clampedScroll - 1))}
                  className="rounded border border-slate-200 p-0.5 hover:bg-slate-100 dark:border-slate-700 cursor-pointer"
                  aria-label="Cuộn lên"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleScroll(Math.min(allLines.length - 4, clampedScroll + 1))}
                  className="rounded border border-slate-200 p-0.5 hover:bg-slate-100 dark:border-slate-700 cursor-pointer"
                  aria-label="Cuộn xuống"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

        {playingAudioId && audioPreviewUrl && (
          <audio controls autoPlay src={audioPreviewUrl} className="h-8 w-full" />
        )}
      </div>
    );
  }

  if (type === 'oled_ssd1306') {
    return (
      <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30 space-y-2">
        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          Chữ hiển thị mặc định trên OLED
        </label>
        <input
          type="text"
          value={properties.displayText ?? ''}
          onChange={(e) => updateProps(id, { displayText: e.target.value, oledBitmap: undefined }, false)}
          placeholder="DIENTUVN"
          className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        {properties.oledBitmap && (
          <button
            type="button"
            onClick={() => updateProps(id, { oledBitmap: undefined })}
            className="w-full rounded-md border border-slate-300 bg-white py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            Xóa ảnh bitmap, quay về hiển thị chữ
          </button>
        )}
        <p className="text-[10px] leading-snug text-slate-500 dark:text-slate-400">
          OLED chỉ sáng khi được cấp nguồn <strong>VCC–GND</strong>. Có thể nhận ảnh bitmap 32×16 hoặc văn bản cuộn từ linh kiện <strong>Thẻ nhớ microSD</strong>.
        </p>
      </div>
    );
  }

  return null;
};
