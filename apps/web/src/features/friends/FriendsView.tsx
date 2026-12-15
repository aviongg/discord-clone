import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { DirectConversation } from '@discord-clone/shared';
import {
  Users,
  MessageSquare,
  Check,
  X,
  Search,
} from 'lucide-react';

interface FriendsData {
  friends: { id: string; friend: any }[];
  pendingIncoming: any[];
  pendingOutgoing: any[];
}

interface FriendsViewProps {
  onDMCreated?: (dm: DirectConversation) => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({ onDMCreated }) => {
  const { setCurrentDM, setProfilePopover } = useUIStore();
  const [tab, setTab] = useState<'online' | 'all' | 'pending' | 'add'>('all');
  const [data, setData] = useState<FriendsData>({ friends: [], pendingIncoming: [], pendingOutgoing: [] });
  const [filterQuery, setFilterQuery] = useState('');
  const [targetUsername, setTargetUsername] = useState('');
  const [addStatus, setAddStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadFriends = async () => {
    try {
      const res = await apiRequest<FriendsData>('/api/friends');
      setData(res);
    } catch (_) {}
  };

  useEffect(() => {
    loadFriends();
  }, []);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUsername.trim()) return;
    try {
      await apiRequest('/api/friends/requests', {
        method: 'POST',
        body: JSON.stringify({ username: targetUsername.trim() }),
      });
      setAddStatus({ ok: true, msg: `Success! Friend request sent to @${targetUsername.trim()}.` });
      setTargetUsername('');
      loadFriends();
    } catch (err: any) {
      setAddStatus({ ok: false, msg: err.message });
    }
  };

  const handleStartDM = async (friendId: string) => {
    try {
      const conv = await apiRequest<DirectConversation>('/api/dms', {
        method: 'POST',
        body: JSON.stringify({ recipientId: friendId }),
      });
      onDMCreated?.(conv);
      setCurrentDM(conv.id);
    } catch (err) {
      console.error(err);
    }
  };

  const onlineFriends = data.friends.filter(f => f.friend.status !== 'offline');
  const activeList = (tab === 'online' ? onlineFriends : data.friends).filter(
    f =>
      f.friend.displayName.toLowerCase().includes(filterQuery.toLowerCase()) ||
      f.friend.username.toLowerCase().includes(filterQuery.toLowerCase())
  );

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] select-none min-w-0">
      {/* Friends Header */}
      <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-3 text-sm font-medium whitespace-nowrap">
          <div className="flex items-center gap-2 text-white font-semibold mr-1">
            <Users className="w-5 h-5 text-[#80848e]" />
            <span>Friends</span>
          </div>

          <div className="w-[1px] h-4 bg-[#4e5058]" />

          <button
            onClick={() => setTab('online')}
            className={`px-2 py-1 rounded transition-colors cursor-pointer ${
              tab === 'online' ? 'bg-[#3f4147] text-white' : 'text-[#b5bac1] hover:bg-[#35373c]/60 hover:text-[#dbdee1]'
            }`}
          >
            Online
          </button>

          <button
            onClick={() => setTab('all')}
            className={`px-2 py-1 rounded transition-colors cursor-pointer ${
              tab === 'all' ? 'bg-[#3f4147] text-white' : 'text-[#b5bac1] hover:bg-[#35373c]/60 hover:text-[#dbdee1]'
            }`}
          >
            All
          </button>

          <button
            onClick={() => setTab('pending')}
            className={`px-2 py-1 rounded transition-colors cursor-pointer ${
              tab === 'pending' ? 'bg-[#3f4147] text-white' : 'text-[#b5bac1] hover:bg-[#35373c]/60 hover:text-[#dbdee1]'
            }`}
          >
            Pending
            {data.pendingIncoming.length + data.pendingOutgoing.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#f23f43] text-white text-[10px] font-bold">
                {data.pendingIncoming.length + data.pendingOutgoing.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab('add')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'add'
                ? 'bg-transparent text-[#23a559]'
                : 'bg-[#248046] hover:bg-[#1a6334] text-white'
            }`}
          >
            Add Friend
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 max-w-4xl">
        {tab === 'add' ? (
          <div>
            <h2 className="text-base font-bold uppercase text-white mb-2">Add Friend</h2>
            <p className="text-xs text-[#b5bac1] mb-4">
              You can add friends with their Discord username (e.g. <code className="text-white">hamza</code>, <code className="text-white">fatima</code>, <code className="text-white">bilal</code>, <code className="text-white">mahnoor</code>).
            </p>

            <form onSubmit={handleSendRequest} className="relative max-w-xl">
              <input
                type="text"
                value={targetUsername}
                onChange={e => setTargetUsername(e.target.value)}
                placeholder="You can add friends with their username."
                className="w-full bg-[#1e1f22] p-3 rounded-lg text-white text-sm outline-none border border-[#202225] pr-36 focus:border-[#00a8fc]"
              />
              <button
                type="submit"
                disabled={!targetUsername.trim()}
                className="absolute right-2 top-2 bottom-2 px-4 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold disabled:opacity-40"
              >
                Send Friend Request
              </button>
            </form>

            {addStatus && (
              <p className={`text-xs mt-3 font-medium ${addStatus.ok ? 'text-[#23a559]' : 'text-[#f23f43]'}`}>
                {addStatus.msg}
              </p>
            )}
          </div>
        ) : tab === 'pending' ? (
          <div>
            <h3 className="text-xs font-bold uppercase text-[#949ba4] mb-3">
              Pending — {data.pendingIncoming.length + data.pendingOutgoing.length}
            </h3>
            {data.pendingIncoming.length === 0 && data.pendingOutgoing.length === 0 ? (
              <p className="text-xs text-[#949ba4]">There are no pending friend requests.</p>
            ) : (
              <div className="space-y-2">
                {data.pendingIncoming.map(r => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#2b2d31] border border-[#35373c]"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={r.sender.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                        alt={r.sender.displayName}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">{r.sender.displayName}</div>
                        <div className="text-xs text-[#949ba4]">Incoming Friend Request • @{r.sender.username}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          await apiRequest(`/api/friends/requests/${r.id}/accept`, { method: 'POST' });
                          loadFriends();
                        }}
                        className="p-2 rounded-full bg-[#2b2d31] hover:bg-[#23a559] text-[#b5bac1] hover:text-white transition-colors"
                        title="Accept"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await apiRequest(`/api/friends/requests/${r.id}/decline`, { method: 'POST' });
                          loadFriends();
                        }}
                        className="p-2 rounded-full bg-[#2b2d31] hover:bg-[#f23f43] text-[#b5bac1] hover:text-white transition-colors"
                        title="Decline"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {data.pendingOutgoing.map(r => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#2b2d31] border border-[#35373c]"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={r.receiver.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                        alt={r.receiver.displayName}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">{r.receiver.displayName}</div>
                        <div className="text-xs text-[#949ba4]">Outgoing Friend Request • @{r.receiver.username}</div>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        await apiRequest(`/api/friends/requests/${r.id}/decline`, { method: 'POST' });
                        loadFriends();
                      }}
                      className="p-2 rounded-full bg-[#1e1f22] hover:bg-[#f23f43] text-[#b5bac1] hover:text-white transition-colors"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Search input matching Discord Friends page */}
            <div className="relative mb-5">
              <input
                type="text"
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                placeholder="Search"
                className="w-full h-8 pl-3 pr-9 rounded bg-[#1e1f22] text-sm text-[#dbdee1] placeholder-[#949ba4] outline-none border border-transparent focus:border-[#5865f2]"
              />
              <Search className="w-4 h-4 absolute right-3 top-2 text-[#949ba4] pointer-events-none" />
            </div>

            <h3 className="text-xs font-bold uppercase text-[#949ba4] mb-3 tracking-wider">
              {tab === 'online' ? 'Online' : 'All Friends'} — {activeList.length}
            </h3>

            <div className="divide-y divide-[#3f4147]/50 border-t border-[#3f4147]/50">
              {activeList.map(f => (
                <div
                  key={f.id}
                  onClick={() => handleStartDM(f.friend.id)}
                  className="flex items-center justify-between py-2.5 px-2.5 -mx-2 rounded-lg hover:bg-[#393c41] group cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      onClick={e => {
                        e.stopPropagation();
                        setProfilePopover({ user: f.friend });
                      }}
                      className="relative w-9 h-9 rounded-full shrink-0"
                    >
                      <img
                        src={f.friend.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                        alt={f.friend.displayName}
                        className="w-full h-full rounded-full object-cover"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#313338] ${
                          f.friend.status === 'online'
                            ? 'bg-[#23a559]'
                            : f.friend.status === 'idle'
                            ? 'bg-[#f0b232]'
                            : f.friend.status === 'dnd'
                            ? 'bg-[#f23f43]'
                            : 'bg-[#80848e]'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-semibold text-white truncate">
                          {f.friend.displayName}
                        </span>
                        <span className="text-xs text-[#949ba4] opacity-0 group-hover:opacity-100 transition-opacity">
                          @{f.friend.username}
                        </span>
                      </div>
                      <div className="text-xs text-[#b5bac1] truncate">
                        {f.friend.customStatus || (f.friend.status === 'offline' ? 'Offline' : 'Online')}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleStartDM(f.friend.id);
                    }}
                    className="p-2 rounded-full bg-[#2b2d31] group-hover:bg-[#1e1f22] text-[#b5bac1] hover:text-white transition-colors"
                    title="Message"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
