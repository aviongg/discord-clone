import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { playMessageSound, playDMSound } from '../../services/sound';
import { SUPPORTED_LANGUAGES } from '@discord-clone/shared';
import {
  X,
  User,
  Palette,
  Globe,
  LogOut,
  Camera,
  Check,
  Info,
  Bell,
  Volume2,
} from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const { user, logout, updateProfile } = useAuthStore();
  const { closeModal, preferredLanguage, setPreferredLanguage, theme, setTheme } = useUIStore();
  const { soundEnabled, toggleSound } = useNotificationStore();

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const [activeTab, setActiveTab] = useState<'account' | 'appearance' | 'language' | 'notifications' | 'about'>('account');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [customStatus, setCustomStatus] = useState(user?.customStatus || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({ displayName, customStatus, bio });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-[#313338] select-none text-[#dbdee1]">
      {/* Settings Left Navigation Sidebar */}
      <div className="w-60 bg-[#2b2d31] flex flex-col items-end py-14 pr-6 shrink-0 border-r border-[#202225]">
        <div className="w-48 space-y-1">
          <div className="px-2.5 pb-1.5 text-[11px] font-bold uppercase text-[#949ba4] tracking-wider">
            User Settings
          </div>

          <button
            onClick={() => setActiveTab('account')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'account'
                ? 'bg-[#404249] text-white'
                : 'text-[#b5bac1] hover:bg-[#35373c] hover:text-[#dbdee1]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>My Account</span>
          </button>

          <button
            onClick={() => setActiveTab('appearance')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'appearance'
                ? 'bg-[#404249] text-white'
                : 'text-[#b5bac1] hover:bg-[#35373c] hover:text-[#dbdee1]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Appearance</span>
          </button>

          <button
            onClick={() => setActiveTab('language')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'language'
                ? 'bg-[#404249] text-white'
                : 'text-[#b5bac1] hover:bg-[#35373c] hover:text-[#dbdee1]'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Translation Language</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'notifications'
                ? 'bg-[#404249] text-white'
                : 'text-[#b5bac1] hover:bg-[#35373c] hover:text-[#dbdee1]'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notifications & Sounds</span>
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'about'
                ? 'bg-[#404249] text-white'
                : 'text-[#b5bac1] hover:bg-[#35373c] hover:text-[#dbdee1]'
            }`}
          >
            <Info className="w-4 h-4" />
            <span>About & Credits</span>
          </button>

          <div className="h-[1px] bg-[#35373c] my-2" />

          <button
            onClick={() => {
              logout();
              closeModal();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-[#f23f43] hover:bg-[#f23f43]/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* Settings Right Content Area */}
      <div className="flex-1 flex justify-between py-14 px-10 overflow-y-auto">
        <div className="max-w-xl w-full">
          {activeTab === 'account' && (
            <div>
              <h2 className="text-xl font-bold text-white mb-6">My Account</h2>

              {/* Profile Card Preview */}
              <div className="bg-[#1e1f22] rounded-xl overflow-hidden mb-6 border border-[#202225]">
                <div
                  className="h-24 w-full"
                  style={{ backgroundColor: user?.bannerColor || '#5865f2' }}
                />
                <div className="px-5 pb-5 relative">
                  <div className="relative -mt-12 mb-3 inline-block">
                    <img
                      src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                      alt={user?.displayName}
                      className="w-20 h-20 rounded-full border-4 border-[#1e1f22] object-cover"
                    />
                  </div>

                  <div className="bg-[#2b2d31] p-4 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase font-bold text-[#949ba4]">Display Name</div>
                        <div className="text-sm font-semibold text-white">{user?.displayName}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase font-bold text-[#949ba4]">Username</div>
                        <div className="text-sm text-white">@{user?.username}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase font-bold text-[#949ba4]">Email</div>
                        <div className="text-sm text-white">{user?.email}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Edit Profile Form */}
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
                    Custom Status
                  </label>
                  <input
                    type="text"
                    value={customStatus}
                    onChange={e => setCustomStatus(e.target.value)}
                    placeholder="What are you up to?"
                    className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
                    About Me (Bio)
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    placeholder="Tell everyone a little about yourself..."
                    className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-[#23a559]">
                    {savedSuccess && '✓ Profile updated successfully!'}
                  </span>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold disabled:opacity-50"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div>
              <h2 className="text-xl font-bold text-white mb-6">Appearance</h2>
              <div className="space-y-4">
                <div
                  onClick={() => setTheme('dark')}
                  className={`p-4 rounded-xl border cursor-pointer transition-colors flex items-center justify-between ${
                    theme === 'dark'
                      ? 'border-[#5865f2] bg-[#5865f2]/10'
                      : 'border-[#35373c] bg-[#2b2d31]'
                  }`}
                >
                  <div>
                    <h4 className="font-semibold text-white text-sm">Discord Dark (Default)</h4>
                    <p className="text-xs text-[#949ba4]">
                      Classic Discord desktop dark theme palette (#313338).
                    </p>
                  </div>
                  {theme === 'dark' && <Check className="w-5 h-5 text-[#5865f2]" />}
                </div>

                <div
                  onClick={() => setTheme('midnight')}
                  className={`p-4 rounded-xl border cursor-pointer transition-colors flex items-center justify-between ${
                    theme === 'midnight'
                      ? 'border-[#5865f2] bg-[#5865f2]/10'
                      : 'border-[#35373c] bg-[#2b2d31]'
                  }`}
                >
                  <div>
                    <h4 className="font-semibold text-white text-sm">Midnight AMOLED</h4>
                    <p className="text-xs text-[#949ba4]">
                      Ultra deep black interface optimized for OLED displays.
                    </p>
                  </div>
                  {theme === 'midnight' && <Check className="w-5 h-5 text-[#5865f2]" />}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'language' && (
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Translation Preference</h2>
              <p className="text-xs text-[#949ba4] mb-6">
                Choose your default target language for the Instant Message Translation feature.
              </p>

              <div className="space-y-2">
                {SUPPORTED_LANGUAGES.map(lang => {
                  const isSelected = preferredLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      onClick={() => setPreferredLanguage(lang.code)}
                      className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'border-[#5865f2] bg-[#5865f2]/15 text-white'
                          : 'border-[#35373c] bg-[#2b2d31] text-[#dbdee1] hover:border-[#4e5058]'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-sm">{lang.name}</div>
                        <div className="text-xs text-[#949ba4]">{lang.nativeName}</div>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-[#5865f2]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Notification Settings</h2>
              <p className="text-xs text-[#949ba4] mb-6">
                Configure desktop sound effects, Web Audio chime synthesis, and real-time unread badges.
              </p>

              <div className="bg-[#1e1f22] rounded-xl p-6 border border-[#202225] space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Enable Audio Sound Alerts</h4>
                    <p className="text-xs text-[#949ba4] mt-0.5">
                      Plays synthesized Web Audio chimes for incoming messages, direct messages, and voice channels.
                    </p>
                  </div>
                  <button
                    onClick={toggleSound}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      soundEnabled ? 'bg-[#23a559]' : 'bg-[#4e5058]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        soundEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="h-[1px] bg-[#35373c]" />

                <div>
                  <h4 className="text-xs uppercase font-bold text-[#949ba4] mb-3">Sound Effects Preview</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => playMessageSound()}
                      className="flex items-center justify-center gap-2 p-3 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-sm text-[#dbdee1] border border-[#35373c] transition-colors"
                    >
                      <Volume2 className="w-4 h-4 text-[#5865f2]" />
                      <span>Test Message Chime</span>
                    </button>
                    <button
                      onClick={() => playDMSound()}
                      className="flex items-center justify-center gap-2 p-3 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-sm text-[#dbdee1] border border-[#35373c] transition-colors"
                    >
                      <Volume2 className="w-4 h-4 text-[#23a559]" />
                      <span>Test DM Chime</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Project Attribution & Credits</h2>
              <p className="text-xs text-[#949ba4] mb-6">
                Official academic project details, developer attribution, and repository information.
              </p>

              <div className="bg-[#1e1f22] rounded-xl p-6 border border-[#202225] space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-[#5865f2] rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-md">
                    DC
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Discord Clone</h3>
                    <p className="text-xs text-[#949ba4]">Full-Stack Communication & Collaborative Productivity Platform</p>
                  </div>
                </div>

                <div className="h-[1px] bg-[#35373c]" />

                <div className="space-y-4">
                  <div>
                    <div className="text-xs uppercase font-bold text-[#949ba4]">Sole Student Developer</div>
                    <div className="text-base font-semibold text-white mt-0.5">Developed by Sneha Ali</div>
                  </div>

                  <div>
                    <div className="text-xs uppercase font-bold text-[#949ba4]">Project Category</div>
                    <div className="text-sm font-medium text-[#dbdee1] mt-0.5">University Full-Stack Application Project</div>
                  </div>

                  <div>
                    <div className="text-xs uppercase font-bold text-[#949ba4]">Application Description</div>
                    <div className="text-sm text-[#dbdee1] mt-0.5">Discord-Inspired Communication & Productivity Platform</div>
                  </div>

                  <div>
                    <div className="text-xs uppercase font-bold text-[#949ba4]">Official GitHub Repository</div>
                    <a
                      href="https://github.com/aviongg/discord-clone"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#5865f2] hover:underline font-mono mt-0.5 inline-block"
                    >
                      https://github.com/aviongg/discord-clone
                    </a>
                  </div>

                  <div>
                    <div className="text-xs uppercase font-bold text-[#949ba4]">Final Deadline</div>
                    <div className="text-sm text-[#dbdee1] mt-0.5">December 10, 2026</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#2b2d31] border border-[#35373c] text-xs text-[#949ba4] leading-relaxed">
                  <strong className="text-white">Academic Notice:</strong> This project is an unofficial academic software development submission for university evaluation. It is not affiliated with, sponsored by, or endorsed by Discord Inc. The GitHub account <code className="text-[#dbdee1]">aviongg</code> is used strictly for repository hosting and development management.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Close Button / ESC indicator */}
        <div className="flex flex-col items-center">
          <button
            onClick={closeModal}
            className="w-9 h-9 rounded-full border-2 border-[#b5bac1] flex items-center justify-center text-[#b5bac1] hover:text-white hover:border-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-bold text-[#b5bac1] mt-1">ESC</span>
        </div>
      </div>
    </div>
  );
};
