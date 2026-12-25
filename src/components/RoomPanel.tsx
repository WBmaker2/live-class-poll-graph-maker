import { useEffect, useState, type FormEvent } from "react";
import { normalizeRoomId } from "../services/pollRoomService";
import type { Teacher } from "../services/teacherAuth";

type RoomPanelProps = {
  roomId: string;
  roomUrl: string;
  mode: "local" | "firebase";
  loginAvailable: boolean;
  teacher: Teacher | null;
  isCreatingRoom: boolean;
  onRoomChange: (roomId: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onCreateRoom: () => void;
};

export function RoomPanel({
  roomId,
  roomUrl,
  mode,
  loginAvailable,
  teacher,
  isCreatingRoom,
  onRoomChange,
  onSignIn,
  onSignOut,
  onCreateRoom,
}: RoomPanelProps) {
  const [draftRoomId, setDraftRoomId] = useState(roomId);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setDraftRoomId(roomId);
  }, [roomId]);

  function syncRoomValue(inputRoomId: string) {
    if (inputRoomId.trim() === "") {
      setDraftRoomId(roomId);
      return;
    }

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

      {loginAvailable ? (
        <div className="room-teacher">
          {teacher ? (
            <>
              <p>교사 로그인: {teacher.email}</p>
              <button className="primary-button" type="button" onClick={onCreateRoom} disabled={isCreatingRoom}>
                {isCreatingRoom ? "방 만드는 중..." : "새 방 만들기"}
              </button>
              <button className="ghost-button" type="button" onClick={onSignOut}>
                로그아웃
              </button>
            </>
          ) : (
            <>
              <p>학생은 로그인 없이 투표합니다. 방을 만들고 관리하려면 로그인해 주세요.</p>
              <button className="secondary-button" type="button" onClick={onSignIn}>
                교사 구글 로그인
              </button>
            </>
          )}
        </div>
      ) : null}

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

      {roomUrl ? (
        <>
          <div className="room-url-block">
            <span>공유 링크</span>
            <input readOnly value={roomUrl} aria-label="공유 링크" />
          </div>

          <button type="button" className="primary-button room-copy-button" onClick={handleCopy}>
            공유 링크 복사
          </button>
        </>
      ) : null}
      <p role="status" aria-live="polite" className="field-warning">
        {message}
      </p>
    </section>
  );
}
