import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import {
  Users,
  UserPlus,
  MessageSquare,
  Check,
  X,
  Clock,
} from 'lucide-react';

interface FriendsData {
  friends: { id: string; friend: any }[];
  pendingIncoming: any[];
  pendingOutgoing: any[];
}

export const FriendsView: React.FC = () => {
  const { setCurrentDM } = useUIStore();
  const [tab, setTab] = useState<'online' | 'all' | 'pending' | 'add'>('all');
  const [data, setData] = useState<FriendsData>({ friends: [], pendingIncoming: [], pendingOutgoing: [] });
  const [targetUsername, setTargetUsername] = useState('');
  const [addStatus, setAddStatus] = useState<string | null>(null);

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
      setAddStatus('Success! Your friend request was sent.');
      setTargetUsername('');
      loadFriends();
    } catch (err: any) {
      setAddStatus(err.message);
    }
  };

  const handleStartDM = async (friendId: string) => {
    try {
      const conv = await apiRequest<any>('/api/dms', {
        method: 'POST',
        body: JSON.stringify({ recipientId: friendId }),
      });
      setCurrentDM(conv.id);
    } catch (err) {
      console.error(err);
    }
  };

  const onlineFriends = data.friends.filter(f => f.friend.status !== 'offline');

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] select-none min-w-0">
      {/* Friends Header */}
      <header className="h-12 px-6 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-4 text-sm font-semibold">
          <div className="flex items-center gap-2 text-white mr-2">
            <Users className="w-5 h-5 text-[#80848e]" />
            <span>Friends</span>
          </div>

          <div className="w-[1px] h-4 bg-[#4e5058]" />

          <button
            onClick={() => setTab('online')}
            className={`px-2 py-1 rounded transition-colors ${
              tab === 'online' ? 'bg-[#35373c] text-white' : 'text-[#b5bac1] hover:text-[#dbdee1]'
            }`}
          >
            Online ({onlineFriends.length})
          </button>

          <button
            onClick={() => setTab('all')}
            className={`px-2 py-1 rounded transition-colors ${
              tab === 'all' ? 'bg-[#35373c] text-white' : 'text-[#b5bac1] hover:text-[#dbdee1]'
            }`}
          >
            All ({data.friends.length})
          </button>

          <button
            onClick={() => setTab('pending')}
            className={`px-2 py-1 rounded transition-colors ${
              tab === 'pending' ? 'bg-[#35373c] text-white' : 'text-[#b5bac1] hover:text-[#dbdee1]'
            }`}
          >
            Pending ({data.pendingIncoming.length + data.pendingOutgoing.length})
          </button>

          <button
            onClick={() => setTab('add')}
            className={`px-2.5 py-0.5 rounded text-xs font-bold transition-colors ${
              tab === 'add'
                ? 'bg-[#23a559] text-white'
                : 'bg-[#23a559]/20 text-[#23a559] hover:bg-[#23a559] hover:text-white'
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
            <p className="text-xs text-[#949ba4] mb-4">
              You can add friends with their Discord username (e.g. <code>sneha</code>, <code>suleman</code>, <code>alex</code>).
            </p>

            <form onSubmit={handleSendRequest} className="relative max-w-xl">
              <input
                type="text"
                value={targetUsername}
                onChange={e => setTargetUsername(e.target.value)}
                placeholder="Enter a Username"
                className="w-full bg-[#1e1f22] p-3 rounded-lg text-white text-sm outline-none border border-[#202225] pr-32 focus:border-[#5865f2]"
              />
              <button
                type="submit"
                disabled={!targetUsername.trim()}
                className="absolute right-2 top-2 bottom-2 px-4 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold disabled:opacity-40"
              >
                Send Request
              </button>
            </form>

            {addStatus && (
              <p className="text-xs mt-3 text-[#23a559] font-medium">{addStatus}</p>
            )}
          </div>
        ) : tab === 'pending' ? (
          <div>
            <h3 className="text-xs font-bold uppercase text-[#949ba4] mb-3">
              Incoming Requests ({data.pendingIncoming.length})
            </h3>
            {data.pendingIncoming.length === 0 ? (
              <p className="text-xs text-[#949ba4]">There are no incoming friend requests.</p>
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
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">{r.sender.displayName}</div>
                        <div className="text-xs text-[#949ba4]">@{r.sender.username}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          await apiRequest(`/api/friends/requests/${r.id}/accept`, { method: 'POST' });
                          loadFriends();
                        }}
                        className="p-2 rounded bg-[#23a559] text-white hover:bg-[#1f924e]"
                        title="Accept"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await apiRequest(`/api/friends/requests/${r.id}/decline`, { method: 'POST' });
                          loadFriends();
                        }}
                        className="p-2 rounded bg-[#f23f43] text-white hover:bg-[#d63438]"
                        title="Decline"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h3 className="text-xs font-bold uppercase text-[#949ba4] mb-3">
              {tab === 'online' ? 'Online Friends' : 'All Friends'} (
              {tab === 'online' ? onlineFriends.length : data.friends.length})
            </h3>

            <div className="divide-y divide-[#35373c]/40">
              {(tab === 'online' ? onlineFriends : data.friends).map(f => (
                <div
                  key={f.id}
                  className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-[#35373c]/40 group transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0">
                      <img
                        src={f.friend.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                        alt={f.friend.displayName}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#313338] ${
                          f.friend.status === 'online'
                            ? 'bg-[#23a559]'
                            : f.friend.status === 'idle'
                            ? 'bg-[#f0b232]'
                            : 'bg-[#80848e]'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white group-hover:underline">
                        {f.friend.displayName}
                      </div>
                      <div className="text-xs text-[#949ba4]">
                        {f.friend.customStatus || `@${f.friend.username}`}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartDM(f.friend.id)}
                    className="p-2 rounded-full bg-[#2b2d31] hover:bg-[#1e1f22] text-[#b5bac1] hover:text-white transition-colors"
                    title="Send Direct Message"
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
