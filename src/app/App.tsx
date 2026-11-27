import { useState, useEffect, useCallback } from 'react';
import { JokeCard } from './components/JokeCard';
import { CategoryFilter } from './components/CategoryFilter';
import { FavoritesList } from './components/FavoritesList';
import { CringeRanking } from './components/CringeRanking';
import { MoodPicker, MoodOption, moods } from './components/MoodPicker';
import { MoodBadge } from './components/MoodBadge';
import { JokeCreator, UserJoke } from './components/JokeCreator';
import { JokeBattle } from './components/JokeBattle';
import { AgeGateModal } from './components/AgeGateModal';
import { CensorToggle } from './components/CensorToggle';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Laugh, Heart, Trophy, Swords, Moon, Sun, Image as ImageIcon, User, BarChart2, Settings } from 'lucide-react';
import { jokes } from './data/jokes';
import riboLogoLight from '../assets/ribo-logo-light.png';
import riboLogoDark from '../assets/ribo-logo-dark.png';
import { Sticker } from './data/defaultStickers';
import { StickersTab } from './components/StickersTab';
import { Toaster } from './components/ui/sonner';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabaseClient';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { MoodDashboard } from './components/MoodDashboard';
import { AuthModal } from './components/AuthModal';
import { SettingsModal, DataStats } from './components/SettingsModal';
import { LanguageSwitcher } from './components/LanguageSwitcher';

interface VoteData {
  funny: number;
  cringe: number;
}

export interface MoodEntry {
  id: string;
  mood: string;
  intensity: number;
  note?: string;
  timestamp: number;
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export default function App() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [currentJokeIndex, setCurrentJokeIndex] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [likedJokes, setLikedJokes] = useState<Set<string>>(new Set());
  const [votes, setVotes] = useState<Record<string, VoteData>>({});
  const [userVotes, setUserVotes] = useState<Record<string, 'funny' | 'cringe'>>({});
  const [todayMood, setTodayMood] = useState<MoodOption | null>(null);
  const [moodPickerOpen, setMoodPickerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('piadas');
  const [userJokes, setUserJokes] = useState<UserJoke[]>([]);
  const [battleVotes, setBattleVotes] = useState<Record<string, 'fire' | 'trash'>>({});
  const [darkMode, setDarkMode] = useState(false);
  const [censorMode, setCensorMode] = useState(true);
  const [ageGateOpen, setAgeGateOpen] = useState(false);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [jokeStickerReactions, setJokeStickerReactions] = useState<Record<string, string[]>>({});
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [user, setUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    // Supabase Auth Listener
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    try {
      const storedFavorites = localStorage.getItem('favoriteJokes');
      const storedLikes = localStorage.getItem('likedJokes');
      const storedVotes = localStorage.getItem('jokeVotes');
      const storedUserVotes = localStorage.getItem('jokeUserVotes');
      const storedMoodKey = localStorage.getItem('moodDayKey');
      const storedMoodId = localStorage.getItem('moodTodayId');
      const storedUserJokes = localStorage.getItem('userJokes');
      const storedBattleVotes = localStorage.getItem('battleVotes');
      const storedDarkMode = localStorage.getItem('darkMode');
      const storedCensorMode = localStorage.getItem('censorMode');
      const storedStickers = localStorage.getItem('userStickers');
      const storedJokeStickerReactions = localStorage.getItem('jokeStickerReactions');

      if (storedFavorites) setFavorites(JSON.parse(storedFavorites));
      if (storedLikes) setLikedJokes(new Set(JSON.parse(storedLikes)));
      if (storedVotes) setVotes(JSON.parse(storedVotes));
      if (storedUserVotes) setUserVotes(JSON.parse(storedUserVotes));
      if (storedUserJokes) setUserJokes(JSON.parse(storedUserJokes));
      if (storedBattleVotes) setBattleVotes(JSON.parse(storedBattleVotes));
      if (storedStickers) setStickers(JSON.parse(storedStickers));
      if (storedJokeStickerReactions) setJokeStickerReactions(JSON.parse(storedJokeStickerReactions));

      const isDark = storedDarkMode === 'true';
      if (isDark) {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }

      // censorMode defaults to true unless explicitly set to false
      if (storedCensorMode === 'false') {
        setCensorMode(false);
      }

      // Load today's mood (resets each day)
      const todayKey = getTodayKey();
      if (storedMoodKey === todayKey && storedMoodId) {
        const found = moods.find(m => m.id === storedMoodId);
        if (found) {
          setTodayMood(found);
        } else {
          setTimeout(() => setMoodPickerOpen(true), 600);
        }
      } else {
        setTimeout(() => setMoodPickerOpen(true), 600);
      }
      // Fetch piadas em tempo real do Supabase
      const fetchSupabaseJokes = async () => {
        const { data, error } = await supabase
          .from('jokes')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: UserJoke[] = data.map((j: any) => ({
            id: j.id,
            content: j.text,
            category: j.category || 'geral',
            author: j.author || 'Anónimo',
            createdAt: new Date(j.created_at).getTime(),
            votes: {
              fire: j.fire_votes || 0,
              trash: j.trash_votes || 0,
            },
          }));
          setUserJokes(mapped);
          localStorage.setItem('userJokes', JSON.stringify(mapped));
        }
      };

      fetchSupabaseJokes();

      // Escutar piadas novas e votos em Realtime pelo Supabase
      const jokesChannel = supabase
        .channel('public:jokes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jokes' },
          () => {
            fetchSupabaseJokes();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn('Could not parse stored data from localStorage:', e);
    }

    return () => {
      subscription.unsubscribe();
      supabase.channel('public:jokes').unsubscribe();
    };
  }, []);

  const handleToggleDarkMode = () => {
    const newDark = !darkMode;
    setDarkMode(newDark);
    if (newDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', String(newDark));
  };

  const handleToggleCensor = () => {
    if (censorMode) {
      // Turning OFF censorship → show age gate
      setAgeGateOpen(true);
    } else {
      // Turning ON censorship → re-enable immediately
      setCensorMode(true);
      localStorage.setItem('censorMode', 'true');
      // If currently on the mature category, switch back to all
      if (selectedCategory === 'censurado') {
        setSelectedCategory('todas');
        setCurrentJokeIndex(0);
      }
    }
  };

  const handleAgeConfirm = () => {
    setAgeGateOpen(false);
    setCensorMode(false);
    localStorage.setItem('censorMode', 'false');
  };

  const handleAgeDeny = () => {
    setAgeGateOpen(false);
    // censorMode stays true
  };

  const filteredJokes = selectedCategory === 'todas'
    ? (censorMode ? jokes.filter(j => !j.mature) : jokes)
    : jokes.filter(joke => joke.category === selectedCategory);

  const safeJokeIndex = filteredJokes.length > 0
    ? (currentJokeIndex >= filteredJokes.length ? 0 : Math.max(0, currentJokeIndex))
    : 0;
  const currentJoke = filteredJokes[safeJokeIndex];

  const handleNext = () => {
    if (filteredJokes.length === 0) return;
    setCurrentJokeIndex((prev) => (prev + 1) % filteredJokes.length);
  };

  const handlePrevious = () => {
    if (filteredJokes.length === 0) return;
    setCurrentJokeIndex((prev) => (prev - 1 + filteredJokes.length) % filteredJokes.length);
  };

  const handleLike = (jokeId: string) => {
    const newLikes = new Set(likedJokes);
    if (newLikes.has(jokeId)) {
      newLikes.delete(jokeId);
    } else {
      newLikes.add(jokeId);
    }
    setLikedJokes(newLikes);
    localStorage.setItem('likedJokes', JSON.stringify(Array.from(newLikes)));
  };

  const handleFavorite = (jokeId: string) => {
    let newFavorites: string[];
    if (favorites.includes(jokeId)) {
      newFavorites = favorites.filter(id => id !== jokeId);
    } else {
      newFavorites = [...favorites, jokeId];
    }
    setFavorites(newFavorites);
    localStorage.setItem('favoriteJokes', JSON.stringify(newFavorites));
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentJokeIndex(0);
  };

  const handleRandom = () => {
    if (filteredJokes.length === 0) return;
    const randomIndex = Math.floor(Math.random() * filteredJokes.length);
    setCurrentJokeIndex(randomIndex);
  };

  const handleCringeVote = useCallback((jokeId: string, vote: 'funny' | 'cringe') => {
    const previousUserVote = userVotes[jokeId];
    const currentVotes = votes[jokeId] || { funny: 0, cringe: 0 };

    if (previousUserVote === vote) {
      const newVotes = {
        ...votes,
        [jokeId]: {
          funny: currentVotes.funny - (vote === 'funny' ? 1 : 0),
          cringe: currentVotes.cringe - (vote === 'cringe' ? 1 : 0),
        },
      };
      const newUserVotes = { ...userVotes };
      delete newUserVotes[jokeId];
      setVotes(newVotes);
      setUserVotes(newUserVotes);
      localStorage.setItem('jokeVotes', JSON.stringify(newVotes));
      localStorage.setItem('jokeUserVotes', JSON.stringify(newUserVotes));
      return;
    }

    const newVotes = {
      ...votes,
      [jokeId]: {
        funny: currentVotes.funny + (vote === 'funny' ? 1 : 0) - (previousUserVote === 'funny' ? 1 : 0),
        cringe: currentVotes.cringe + (vote === 'cringe' ? 1 : 0) - (previousUserVote === 'cringe' ? 1 : 0),
      },
    };
    const newUserVotes = { ...userVotes, [jokeId]: vote };
    setVotes(newVotes);
    setUserVotes(newUserVotes);
    localStorage.setItem('jokeVotes', JSON.stringify(newVotes));
    localStorage.setItem('jokeUserVotes', JSON.stringify(newUserVotes));
  }, [votes, userVotes]);

  const handleSelectMood = (mood: MoodOption) => {
    setTodayMood(mood);
    const todayKey = getTodayKey();
    localStorage.setItem('moodDayKey', todayKey);
    localStorage.setItem('moodTodayId', mood.id);
  };

  const handleApplyMoodSuggestion = (category: string) => {
    setSelectedCategory(category);
    setCurrentJokeIndex(0);
    setActiveTab('piadas');
    setMoodPickerOpen(false);
  };

  const handleJokeCreated = async (joke: UserJoke) => {
    // 1. Atualizar localmente de imediato (otimista)
    const newUserJokes = [joke, ...userJokes];
    setUserJokes(newUserJokes);
    localStorage.setItem('userJokes', JSON.stringify(newUserJokes));

    // 2. Gravar no Supabase
    try {
      const { data, error } = await supabase.from('jokes').insert({
        text: joke.content,
        category: joke.category,
        author: joke.author,
        fire_votes: 0,
        trash_votes: 0,
      }).select().single();

      if (!error && data) {
        // Atualizar o id local com o UUID gerado pelo Supabase
        setUserJokes(prev => prev.map(j => j.id === joke.id ? { ...j, id: data.id } : j));
      }
    } catch (err) {
      console.warn('Erro ao salvar piada no Supabase:', err);
    }
  };

  const handleBattleVote = async (jokeId: string, vote: 'fire' | 'trash') => {
    const previousVote = battleVotes[jokeId];

    // Update user's vote state
    let newBattleVotes = { ...battleVotes };
    if (previousVote === vote) {
      delete newBattleVotes[jokeId];
    } else {
      newBattleVotes[jokeId] = vote;
    }
    setBattleVotes(newBattleVotes);
    localStorage.setItem('battleVotes', JSON.stringify(newBattleVotes));

    let targetJoke: UserJoke | undefined;

    // Update joke votes localmente
    const updatedJokes = userJokes.map(joke => {
      if (joke.id !== jokeId) return joke;

      const newVotes = { ...joke.votes };

      // Remove previous vote if it exists
      if (previousVote === 'fire') newVotes.fire = Math.max(0, newVotes.fire - 1);
      if (previousVote === 'trash') newVotes.trash = Math.max(0, newVotes.trash - 1);

      // Add new vote if different from previous
      if (previousVote !== vote) {
        if (vote === 'fire') newVotes.fire += 1;
        if (vote === 'trash') newVotes.trash += 1;
      }

      const updated = { ...joke, votes: newVotes };
      targetJoke = updated;
      return updated;
    });

    setUserJokes(updatedJokes);
    localStorage.setItem('userJokes', JSON.stringify(updatedJokes));

    // Sincronizar voto com o Supabase se a piada tiver ID do Supabase (UUID)
    if (targetJoke && !jokeId.startsWith('user-')) {
      try {
        await supabase
          .from('jokes')
          .update({
            fire_votes: targetJoke.votes.fire,
            trash_votes: targetJoke.votes.trash,
          })
          .eq('id', jokeId);
      } catch (err) {
        console.warn('Erro ao atualizar votos no Supabase:', err);
      }
    }
  };

  const handleDeleteJoke = async (jokeId: string) => {
    const updatedJokes = userJokes.filter(joke => joke.id !== jokeId);
    setUserJokes(updatedJokes);
    localStorage.setItem('userJokes', JSON.stringify(updatedJokes));

    // Also remove vote for this joke
    const newBattleVotes = { ...battleVotes };
    delete newBattleVotes[jokeId];
    setBattleVotes(newBattleVotes);
    localStorage.setItem('battleVotes', JSON.stringify(newBattleVotes));

    // Apagar no Supabase
    if (!jokeId.startsWith('user-')) {
      try {
        await supabase.from('jokes').delete().eq('id', jokeId);
      } catch (err) {
        console.warn('Erro ao deletar piada no Supabase:', err);
      }
    }
  };

  const handleStickerCreated = (sticker: Sticker) => {
    const newStickers = [sticker, ...stickers];
    setStickers(newStickers);
    localStorage.setItem('userStickers', JSON.stringify(newStickers));
  };

  const handleDeleteSticker = (id: string) => {
    const newStickers = stickers.filter(s => s.id !== id);
    setStickers(newStickers);
    localStorage.setItem('userStickers', JSON.stringify(newStickers));
  };

  const handleAddStickerReaction = (jokeId: string, sticker: Sticker) => {
    const currentList = jokeStickerReactions[jokeId] || [];
    if (!currentList.includes(sticker.image)) {
      const updated = {
        ...jokeStickerReactions,
        [jokeId]: [...currentList, sticker.image].slice(-6),
      };
      setJokeStickerReactions(updated);
      localStorage.setItem('jokeStickerReactions', JSON.stringify(updated));
    }
  };

  const handleReactToCurrentJokeWithSticker = (sticker: Sticker) => {
    if (currentJoke) {
      handleAddStickerReaction(currentJoke.id, sticker);
    }
  };

  const favoriteJokes = jokes.filter(joke => favorites.includes(joke.id));
  const totalVotes = Object.values(votes).reduce((acc, v) => acc + v.funny + v.cringe, 0);

  const handleResetMood = () => {
    localStorage.removeItem('moodDayKey');
    localStorage.removeItem('moodTodayId');
    setTodayMood(null);
  };

  const handleExportData = () => {
    const backupData = {
      app: 'RIBO',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      favorites,
      likedJokes: Array.from(likedJokes),
      votes,
      userVotes,
      userJokes,
      battleVotes,
      stickers,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ribo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (data: any): boolean => {
    if (!data || typeof data !== 'object') return false;
    let importedAny = false;
    if (Array.isArray(data.favorites)) {
      setFavorites(data.favorites);
      localStorage.setItem('favoriteJokes', JSON.stringify(data.favorites));
      importedAny = true;
    }
    if (Array.isArray(data.likedJokes)) {
      setLikedJokes(new Set(data.likedJokes));
      localStorage.setItem('likedJokes', JSON.stringify(data.likedJokes));
      importedAny = true;
    }
    if (data.votes && typeof data.votes === 'object') {
      setVotes(data.votes);
      localStorage.setItem('jokeVotes', JSON.stringify(data.votes));
      importedAny = true;
    }
    if (data.userVotes && typeof data.userVotes === 'object') {
      setUserVotes(data.userVotes);
      localStorage.setItem('jokeUserVotes', JSON.stringify(data.userVotes));
      importedAny = true;
    }
    if (Array.isArray(data.userJokes)) {
      setUserJokes(data.userJokes);
      localStorage.setItem('userJokes', JSON.stringify(data.userJokes));
      importedAny = true;
    }
    if (data.battleVotes && typeof data.battleVotes === 'object') {
      setBattleVotes(data.battleVotes);
      localStorage.setItem('battleVotes', JSON.stringify(data.battleVotes));
      importedAny = true;
    }
    if (Array.isArray(data.stickers)) {
      setStickers(data.stickers);
      localStorage.setItem('userStickers', JSON.stringify(data.stickers));
      importedAny = true;
    }
    return importedAny;
  };

  const handleClearData = (scope: 'all' | 'favorites' | 'votes' | 'stickers') => {
    if (scope === 'all') {
      localStorage.removeItem('favoriteJokes');
      localStorage.removeItem('likedJokes');
      localStorage.removeItem('jokeVotes');
      localStorage.removeItem('jokeUserVotes');
      localStorage.removeItem('userJokes');
      localStorage.removeItem('battleVotes');
      localStorage.removeItem('userStickers');
      localStorage.removeItem('jokeStickerReactions');
      localStorage.removeItem('moodDayKey');
      localStorage.removeItem('moodTodayId');
      setFavorites([]);
      setLikedJokes(new Set());
      setVotes({});
      setUserVotes({});
      setUserJokes([]);
      setBattleVotes({});
      setStickers([]);
      setJokeStickerReactions({});
      setTodayMood(null);
    } else if (scope === 'favorites') {
      localStorage.removeItem('favoriteJokes');
      localStorage.removeItem('likedJokes');
      setFavorites([]);
      setLikedJokes(new Set());
    } else if (scope === 'votes') {
      localStorage.removeItem('jokeVotes');
      localStorage.removeItem('jokeUserVotes');
      localStorage.removeItem('battleVotes');
      setVotes({});
      setUserVotes({});
      setBattleVotes({});
    } else if (scope === 'stickers') {
      localStorage.removeItem('userStickers');
      localStorage.removeItem('jokeStickerReactions');
      setStickers([]);
      setJokeStickerReactions({});
    }
  };

  const dataStats: DataStats = {
    favoritesCount: favorites.length,
    likesCount: likedJokes.size,
    votesCount: totalVotes,
    stickersCount: stickers.length,
    battleJokesCount: userJokes.length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 via-rose-50 to-purple-100 dark:from-neutral-950 dark:via-purple-950/20 dark:to-neutral-950 transition-colors duration-500">
      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Settings & Privacy Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        censorMode={censorMode}
        onToggleCensor={handleToggleCensor}
        user={user}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onSignOut={() => auth.signOut()}
        todayMood={todayMood}
        onOpenMoodPicker={() => setMoodPickerOpen(true)}
        onResetMood={handleResetMood}
        dataStats={dataStats}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onClearData={handleClearData}
      />

      {/* Mood Picker Modal */}
      <MoodPicker
        isOpen={moodPickerOpen}
        currentMood={todayMood}
        onSelectMood={handleSelectMood}
        onApplySuggestion={handleApplyMoodSuggestion}
        onClose={() => setMoodPickerOpen(false)}
      />

      {/* Age Gate Modal */}
      <AgeGateModal
        isOpen={ageGateOpen}
        onConfirm={handleAgeConfirm}
        onDeny={handleAgeDeny}
      />

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Header */}
        <div className="relative overflow-hidden flex flex-col items-center justify-center mb-10 py-12 px-6 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-white/60 dark:border-neutral-700/50 transition-all duration-500 hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1">
          {/* Controls row */}
          <div className="self-stretch flex items-center justify-between gap-2.5 mb-6 flex-wrap">
            <LanguageSwitcher />

            <div className="flex items-center gap-2">
              <button
                onClick={() => user ? supabase.auth.signOut() : setIsAuthModalOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all duration-200 active:scale-95"
                title={user ? t('app.logout') : t('app.login')}
              >
                {user && user.user_metadata?.avatar_url ? (
                  <img src={user.user_metadata.avatar_url} alt="User" className="w-4 h-4 rounded-full" />
                ) : (
                  <User className="w-4 h-4" />
                )}
                <span className="text-xs sm:text-sm font-medium hidden sm:inline">
                  {user ? (user.email?.split('@')[0] || t('app.logout')) : t('app.login')}
                </span>
              </button>
              <CensorToggle censorMode={censorMode} onToggle={handleToggleCensor} />
              <button
                onClick={() => setIsSettingsModalOpen(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all duration-200 hover:scale-105 active:scale-95"
                title={t('settings.modalTitle')}
                aria-label={t('settings.modalTitle')}
              >
                <Settings className="w-4 h-4 text-orange-500" />
                <span className="text-xs sm:text-sm font-medium hidden sm:inline">
                  {t('settings.button')}
                </span>
              </button>
            </div>
          </div>

          <img
            src={darkMode ? riboLogoDark : riboLogoLight}
            alt="RIBO Logo"
            className="h-36 sm:h-48 md:h-56 w-auto mb-4 drop-shadow-md hover:scale-105 transition-transform duration-300 mx-auto"
          />
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-neutral-50 mb-3">
            {t('app.title')}
          </h1>
          <p className="text-center text-neutral-600 dark:text-neutral-400 text-base md:text-lg max-w-md leading-relaxed">
            {t('app.subtitle')}
          </p>

          {/* Mood Badge */}
          <div className="mt-6">
            <MoodBadge mood={todayMood} onClick={() => setMoodPickerOpen(true)} />
          </div>
        </div>

        {/* Censor mode banner */}
        {!censorMode && (
          <div className="mb-6 px-5 py-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex items-center gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
              <span className="text-xl">🔞</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-red-900 dark:text-red-300 mb-0.5">
                {t('censor.active')}
              </p>
              <p className="text-xs text-red-700 dark:text-red-400">
                {t('censor.description')}
              </p>
            </div>
            <button
              onClick={handleToggleCensor}
              className="flex-shrink-0 text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 transition-colors underline"
            >
              {t('censor.turnOff')}
            </button>
          </div>
        )}

        {/* Mood suggestion banner (if mood selected) */}
        {todayMood && selectedCategory === todayMood.suggestedCategory && todayMood.suggestedCategory !== 'todas' && (
          <div className={`mb-6 px-5 py-4 rounded-2xl ${todayMood.bg} border ${todayMood.border} flex items-center gap-4`}>
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white/50 dark:bg-black/20 flex items-center justify-center">
              <span className="text-xl">{todayMood.emoji}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold ${todayMood.text} mb-0.5`}>
                {t('app.moodBanner.mode', { mood: t(`moods.labels.${todayMood.id}`) })}
              </p>
              <p className={`text-xs ${todayMood.text} opacity-80`}>
                {t('app.moodBanner.subtitle')}
              </p>
            </div>
            <button
              onClick={() => handleCategoryChange('todas')}
              className={`flex-shrink-0 text-xs font-medium ${todayMood.text} hover:opacity-100 transition-opacity underline`}
            >
              {t('app.moodBanner.viewAll')}
            </button>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 mb-10 bg-white/50 dark:bg-neutral-900/50 backdrop-blur-xl p-2 rounded-2xl border border-white/40 dark:border-neutral-700/50 shadow-sm">
            <TabsTrigger
              value="piadas"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <Laugh className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.jokes')}</span>
              <span className="sm:hidden">{t('tabs.jokes')}</span>
            </TabsTrigger>
            <TabsTrigger
              value="favoritos"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <Heart className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.favorites')}</span>
              <span className="sm:hidden">{t('tabs.favorites')}</span>
              {favorites.length > 0 && (
                <span className="ml-1.5 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {favorites.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="ranking"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <Trophy className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.ranking')}</span>
              <span className="sm:hidden">{t('tabs.ranking')}</span>
              {totalVotes > 0 && (
                <span className="ml-1.5 bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {totalVotes}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="batalha"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <Swords className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.battle')}</span>
              <span className="sm:hidden">{t('tabs.battle')}</span>
              {userJokes.length > 0 && (
                <span className="ml-1.5 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {userJokes.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="stickers"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.stickers')}</span>
              <span className="sm:hidden">{t('tabs.stickers')}</span>
              {stickers.length > 0 && (
                <span className="ml-1.5 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {stickers.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="dashboard"
              className="text-sm font-medium data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-800 data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-500 data-[state=active]:shadow-sm rounded-xl transition-all"
            >
              <BarChart2 className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t('tabs.dashboard')}</span>
              <span className="sm:hidden text-[10px]">{t('tabs.dashboard').substring(0, 4)}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="piadas" className="space-y-6">
            <CategoryFilter
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              censorMode={censorMode}
            />

            {filteredJokes.length > 0 ? (
              <JokeCard
                joke={currentJoke}
                isLiked={likedJokes.has(currentJoke.id)}
                isFavorite={favorites.includes(currentJoke.id)}
                onLike={handleLike}
                onFavorite={handleFavorite}
                onNext={handleNext}
                onPrevious={handlePrevious}
                onRandom={handleRandom}
                currentIndex={safeJokeIndex}
                totalJokes={filteredJokes.length}
                votes={votes}
                userVotes={userVotes}
                onCringeVote={handleCringeVote}
                censorMode={censorMode}
                stickerReactions={jokeStickerReactions[currentJoke.id] || []}
                userStickers={stickers}
                onAddStickerReaction={handleAddStickerReaction}
                onGoToStickersTab={() => setActiveTab('stickers')}
              />
            ) : (
              <div className="text-center py-16 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800">
                <p className="text-neutral-500 dark:text-neutral-400 text-sm">{t('jokes.emptyCategory')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="favoritos">
            <FavoritesList
              jokes={favoriteJokes}
              likedJokes={likedJokes}
              onLike={handleLike}
              onFavorite={handleFavorite}
            />
          </TabsContent>

          <TabsContent value="ranking" className="space-y-6">
            <CringeRanking votes={votes} />
          </TabsContent>

          <TabsContent value="dashboard">
            <MoodDashboard />
          </TabsContent>

          <TabsContent value="batalha" className="space-y-6">
            <JokeCreator onJokeCreated={handleJokeCreated} />
            <JokeBattle
              jokes={userJokes}
              userVotes={battleVotes}
              onVote={handleBattleVote}
              onDeleteJoke={handleDeleteJoke}
            />
          </TabsContent>

          <TabsContent value="stickers" className="space-y-6">
            <StickersTab
              stickers={stickers}
              onDeleteSticker={handleDeleteSticker}
              onStickerCreated={handleStickerCreated}
              onReactToCurrentJoke={handleReactToCurrentJokeWithSticker}
            />
          </TabsContent>
        </Tabs>

        {/* Footer with Settings & Privacy Shortcut */}
        <footer className="mt-16 pt-8 pb-4 text-center border-t border-neutral-200/60 dark:border-neutral-800/60 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex flex-wrap items-center justify-center gap-4 mb-2">
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="hover:text-orange-600 dark:hover:text-orange-400 font-medium transition-colors flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5 text-orange-500" />
              {t('settings.modalTitle')}
            </button>
            <span className="text-neutral-300 dark:text-neutral-700">•</span>
            <span>{t('settings.terms.appInfo')}</span>
          </div>
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
            {t('settings.terms.madeWith')}
          </p>
        </footer>
      </div>

      {/* Global Notifications for Sticker Copied / Saved */}
      <Toaster richColors position="bottom-center" />
    </div>
  );
}