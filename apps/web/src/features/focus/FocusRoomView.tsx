import React, { useState, useEffect, useCallback } from 'react';
import { FocusRoom } from '@discord-clone/shared';
import { useAuthStore } from '../../stores/authStore';
import { apiRequest } from '../../services/api';
import { getSocket } from '../../services/socket';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  UserCheck,
  Flame,
  Coffee,
  CheckCircle,
  Crown,
} from 'lucide-react';

interface FocusRoomViewProps {
  room: FocusRoom;
  onRefresh: () => void;
}

export const FocusRoomView: React.FC<FocusRoomViewProps> = ({ room: initialRoom, onRefresh }) => {
  const { user } = useAuthStore();
  const [room, setRoom] = useState<FocusRoom>(initialRoom);
  const [secondsLeft, setSecondsLeft] = useState<number>(initialRoom.remainingSeconds);
  const [isJoined, setIsJoined] = useState(
    initialRoom.participants.some(p => p.userId === user?.id)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync authoritative state from backend whenever entering a room
  const fetchRoomState = useCallback(async () => {
    try {
      const fresh = await apiRequest<FocusRoom>(`/api/focus-rooms/${initialRoom.id}`);
      setRoom(fresh);
      setSecondsLeft(fresh.remainingSeconds);
      setIsJoined(fresh.participants.some(p => p.userId === user?.id));
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Focus Room');
    }
  }, [initialRoom.id, user?.id]);

  useEffect(() => {
    setRoom(initialRoom);
    setSecondsLeft(initialRoom.remainingSeconds);
    setIsJoined(initialRoom.participants.some(p => p.userId === user?.id));
    fetchRoomState();
  }, [initialRoom.id]);

  // Real-time socket sync
  useEffect(() => {
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.FOCUS_JOIN, initialRoom.id);

    const handleFocusState = (updatedRoom: FocusRoom) => {
      if (updatedRoom.id === initialRoom.id) {
        setRoom(updatedRoom);
        setSecondsLeft(updatedRoom.remainingSeconds);
        setIsJoined(updatedRoom.participants.some(p => p.userId === user?.id));
      }
    };

    socket.on(SOCKET_EVENTS.FOCUS_STATE, handleFocusState);

    return () => {
      socket.emit(SOCKET_EVENTS.FOCUS_LEAVE, initialRoom.id);
      socket.off(SOCKET_EVENTS.FOCUS_STATE, handleFocusState);
    };
  }, [initialRoom.id, user?.id]);

  // Client-side authoritative ticking between server syncs
  useEffect(() => {
    if (room.phase === 'IDLE' || room.isPaused || !room.endsAt) {
      return;
    }

    const computeRemaining = () => {
      const now = Date.now();
      const end = new Date(room.endsAt!).getTime();
      return Math.max(0, Math.round((end - now) / 1000));
    };

    const initialDiff = computeRemaining();
    setSecondsLeft(initialDiff);
    if (initialDiff === 0) {
      return;
    }

    const interval = setInterval(() => {
      const diff = computeRemaining();
      setSecondsLeft(diff);

      if (diff === 0) {
        clearInterval(interval);
        fetchRoomState();
        onRefresh();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [room.phase, room.isPaused, room.endsAt, fetchRoomState, onRefresh]);

  const handleAction = async (
    action: 'START' | 'PAUSE' | 'RESUME' | 'SKIP' | 'RESET',
    phase?: 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK'
  ) => {
    try {
      setErrorMsg(null);
      const updated = await apiRequest<FocusRoom>(`/api/focus-rooms/${room.id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action, phase }),
      });
      setRoom(updated);
      setSecondsLeft(updated.remainingSeconds);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Focus action failed');
    }
  };

  const handleToggleJoin = async () => {
    try {
      setErrorMsg(null);
      if (isJoined) {
        const updated = await apiRequest<FocusRoom>(`/api/focus-rooms/${room.id}/leave`, {
          method: 'POST',
        });
        setRoom(updated);
        setIsJoined(false);
      } else {
        const updated = await apiRequest<FocusRoom>(`/api/focus-rooms/${room.id}/join`, {
          method: 'POST',
        });
        setRoom(updated);
        setIsJoined(true);
      }
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update participation');
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercent =
    room.durationSeconds > 0
      ? Math.max(
          0,
          Math.min(100, Math.round(((room.durationSeconds - secondsLeft) / room.durationSeconds) * 100))
        )
      : 0;

  const isSessionFinished = room.phase !== 'IDLE' && !room.isPaused && secondsLeft === 0;

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] select-none overflow-y-auto">
      {/* Room Header */}
      <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 bg-[#313338]">
        <div className="flex items-center gap-2.5 truncate">
          <div className="p-1.5 rounded bg-[#5865f2]/20 text-[#5865f2]">
            <Flame className="w-4 h-4" />
          </div>
          <h2 className="font-semibold text-white text-base leading-tight truncate">{room.name}</h2>
          <div className="w-[1px] h-4 bg-[#4e5058] mx-1 shrink-0" />
          <p className="text-xs text-[#949ba4] truncate">
            {room.description || 'Synchronized Collaborative Pomodoro Room'}
          </p>
        </div>

        <button
          onClick={handleToggleJoin}
          className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            isJoined
              ? 'bg-[#f23f43]/15 text-[#f23f43] hover:bg-[#f23f43] hover:text-white'
              : 'bg-[#23a559] text-white hover:bg-[#1f924e]'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>{isJoined ? 'Leave Room' : 'Join Room'}</span>
        </button>
      </header>

      {/* Main Focus Dashboard */}
      <div className="max-w-3xl mx-auto w-full px-6 py-8 flex flex-col items-center">
        {errorMsg && (
          <div className="w-full mb-4 p-3 rounded bg-[#f23f43]/15 border border-[#f23f43]/30 text-xs text-[#f23f43]">
            {errorMsg}
          </div>
        )}

        {/* Phase Badge */}
        <div className="mb-4">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase flex items-center gap-1.5 ${
              room.phase === 'FOCUS'
                ? 'bg-[#5865f2]/20 text-[#5865f2] border border-[#5865f2]/40'
                : room.phase === 'SHORT_BREAK' || room.phase === 'LONG_BREAK'
                ? 'bg-[#23a559]/20 text-[#23a559] border border-[#23a559]/40'
                : 'bg-[#2b2d31] text-[#949ba4] border border-[#35373c]'
            }`}
          >
            {room.phase === 'FOCUS' ? (
              <>
                <Flame className="w-3.5 h-3.5" /> {isSessionFinished ? 'FOCUS COMPLETE' : 'FOCUS SESSION'}
              </>
            ) : room.phase === 'SHORT_BREAK' ? (
              <>
                <Coffee className="w-3.5 h-3.5" /> SHORT BREAK
              </>
            ) : room.phase === 'LONG_BREAK' ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" /> LONG BREAK
              </>
            ) : (
              'ROOM IDLE — READY TO START'
            )}
          </span>
        </div>

        {/* Countdown Display */}
        <div className="relative w-60 h-60 rounded-full bg-[#2b2d31] border-4 border-[#35373c] flex flex-col items-center justify-center shadow-lg mb-6">
          <div className="text-5xl font-mono font-bold text-white tracking-tight">
            {formatTimer(secondsLeft)}
          </div>
          <span className="text-xs text-[#949ba4] mt-2 font-medium">
            {room.isPaused
              ? 'PAUSED'
              : isSessionFinished
              ? 'SESSION COMPLETE'
              : room.phase !== 'IDLE'
              ? 'SYNCED TIMER'
              : 'POMODORO'}
          </span>

          <div
            className="absolute inset-0 rounded-full border-4 border-[#5865f2] transition-all duration-1000 pointer-events-none opacity-40"
            style={{ clipPath: `inset(0 0 ${100 - progressPercent}% 0)` }}
          />
        </div>

        {/* Completed Sessions Stats */}
        <div className="flex items-center gap-4 text-xs text-[#949ba4] mb-6">
          <span>
            Sessions completed: <strong className="text-white">{room.completedSessionsCount}</strong>
          </span>
          <span>•</span>
          <span>
            Target: <strong>4 sessions</strong> before long break
          </span>
        </div>

        {/* Server-authoritative Control Buttons */}
        <div className="flex items-center gap-3 mb-10">
          {room.phase === 'IDLE' || isSessionFinished ? (
            <button
              onClick={() => handleAction('START', 'FOCUS')}
              className="px-6 py-2.5 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isSessionFinished ? 'Start Next 25m Focus' : 'Start 25m Focus'}</span>
            </button>
          ) : room.isPaused ? (
            <button
              onClick={() => handleAction('RESUME')}
              className="px-6 py-2.5 rounded-lg bg-[#23a559] hover:bg-[#1f924e] text-white font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Session</span>
            </button>
          ) : (
            <button
              onClick={() => handleAction('PAUSE')}
              className="px-6 py-2.5 rounded-lg bg-[#f0b232] hover:bg-[#d99f2b] text-black font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </button>
          )}

          <button
            onClick={() => handleAction('SKIP')}
            title="Skip to next phase"
            className="p-2.5 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-[#dbdee1] border border-[#35373c] transition-colors cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <button
            onClick={() => handleAction('RESET')}
            title="Reset Pomodoro Schedule"
            className="p-2.5 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-[#dbdee1] border border-[#35373c] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        {/* Participants Grid */}
        <div className="w-full bg-[#2b2d31] rounded-xl p-5 border border-[#202225]">
          <h3 className="text-xs font-bold text-[#949ba4] uppercase tracking-wider mb-3 flex items-center justify-between">
            <span>Participants in Focus ({room.participants.length})</span>
            <span className="text-[11px] text-[#23a559] font-normal">● Live Sync</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {room.participants.map(p => {
              const isHostUser = p.userId === room.hostId;
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-[#1e1f22] border border-[#35373c]/50"
                >
                  <img
                    src={p.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                    alt={p.user.displayName}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div className="flex flex-col truncate">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-semibold text-white truncate">
                        {p.user.displayName}
                      </span>
                      {isHostUser && (
                        <span title="Host" className="shrink-0">
                          <Crown className="w-3.5 h-3.5 text-[#f0b232]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#949ba4] truncate">
                      {isHostUser ? 'Room Host' : 'Studying'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
