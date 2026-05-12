import { useEffect, useState, type FormEvent } from "react";
import { normalizeRoomId } from "../services/pollRoomService";

type RoomPanelProps = {
  roomId: string;
  roomUrl: string;
  mode: "local" | "firebase";
  onRoomChange: (roomId: string) => void;
};

export function RoomPanel({
  roomId,
  roomUrl,
  mode,
  onRoomChange,
}: RoomPanelProps) {
  const [draftRoomId, setDraftRoomId] = useState(roomId);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setDraftRoomId(roomId);
  }, [roomId]);

  function syncRoomValue(inputRoomId: string) {
    const normalizedRoomId = normalizeRoomId(inputRoomId);
    setDraftRoomId(normalizedRoomId);
    onRoomChange(normalizedRoomId);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    syncRoomValue(draftRoomId);
  }

  async function handleCopy() {
    if (!roomUrl) {
      setMessage("공유 링크를 생성할 수 없습니다.");
      return;
    }

    if (typeof navigator === "undefined" || typeof navigator.clipboard?.writeText !== "function") {
      setMessage("공유 링크 복사를 지원하지 않아 아래 링크를 직접 선택해 주세요.");
      return;
    }

    try {
      await navigator.clipboard.writeText(roomUrl);
      setMessage("공유 링크가 복사되었습니다.");
    } catch {
      setMessage("공유 링크 복사에 실패했습니다.");
    }
  }

  return (
    <section className="room-panel" aria-labelledby="room-panel-title">
      <p className="section-kicker">실시간 방</p>
      <h3 id="room-panel-title">실시간 방 접속</h3>

      <p className="room-status" role="status" aria-live="polite">
        {mode === "firebase" ? "Firebase 실시간 모드" : "로컬 모드"}
      </p>

      <form className="room-form" onSubmit={handleSubmit} aria-label="방 코드">
        <label className="field">
          <span>방 코드</span>
          <input
            value={draftRoomId}
            onChange={(event) => setDraftRoomId(event.target.value)}
            onBlur={() => syncRoomValue(draftRoomId)}
            maxLength={32}
            aria-label="방 코드"
          />
        </label>
        <button className="secondary-button" type="submit">
          방 입장
        </button>
      </form>

      <div className="room-url-block">
        <span>공유 링크</span>
        <input readOnly value={roomUrl} aria-label="공유 링크" />
      </div>

      <button type="button" className="primary-button room-copy-button" onClick={handleCopy}>
        공유 링크 복사
      </button>
      <p role="status" aria-live="polite" className="field-warning">
        {message}
      </p>
    </section>
  );
}
