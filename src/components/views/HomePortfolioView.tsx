import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Edit3,
  ExternalLink,
  Film,
  ImagePlus,
  MapPin,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PortfolioCategory,
  PortfolioItem,
  SkillCategory,
  SkillItem,
  SocialLinks,
  StudioProfile,
} from '../../types';
import { compressImageFile, createId, formatCurrency, normalizeUrl } from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
  SOCIAL_PLATFORMS,
  SafeImage,
  SocialLinkRow,
} from '../ui/Shared';

interface HomePortfolioViewProps {
  profile: StudioProfile;
  skills: SkillItem[];
  portfolio: PortfolioItem[];
  stats: {
    deliveredProjects: number;
    upcomingShoots: number;
    gearCount: number;
    netCashflow: number;
  };
  onUpdateProfile: (profile: StudioProfile) => void;
  onSaveSkill: (skill: SkillItem) => void;
  onDeleteSkill: (id: string) => void;
  onSavePortfolio: (item: PortfolioItem) => void;
  onDeletePortfolio: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const SKILL_CATEGORIES: SkillCategory[] = [
  'Cinematography',
  'Post-Production',
  'Direction',
  'Aerial & Motion',
  'Audio',
  'Strategy',
];

const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Commercial',
  'Music Video',
  'Automotive',
  'Editorial',
  'Aerial',
  'Reels',
];

const EMPTY_LINKS: SocialLinks = { youtube: '', tiktok: '', instagram: '', facebook: '' };

export function HomePortfolioView({
  profile,
  skills,
  portfolio,
  stats,
  onUpdateProfile,
  onSaveSkill,
  onDeleteSkill,
  onSavePortfolio,
  onDeletePortfolio,
  onNotify,
}: HomePortfolioViewProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState<StudioProfile>(profile);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [skillFilter, setSkillFilter] = useState<'All' | SkillCategory>('All');
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [skillDraft, setSkillDraft] = useState<SkillItem>({
    id: '',
    name: '',
    category: 'Cinematography',
    level: 'Advanced',
  });

  const [portfolioFilter, setPortfolioFilter] = useState<'All' | PortfolioCategory>('All');
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portfolioDraft, setPortfolioDraft] = useState<PortfolioItem>({
    id: '',
    title: '',
    category: 'Commercial',
    client: '',
    year: String(new Date().getFullYear()),
    format: '4K · 01:00',
    description: '',
    thumbnail: '',
    featured: false,
    links: { ...EMPTY_LINKS },
  });
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const [lightboxItem, setLightboxItem] = useState<PortfolioItem | null>(null);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxItem]);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'skill' | 'portfolio';
    id: string;
    label: string;
  } | null>(null);

  const filteredSkills = useMemo(
    () => (skillFilter === 'All' ? skills : skills.filter((s) => s.category === skillFilter)),
    [skills, skillFilter]
  );

  const filteredPortfolio = useMemo(
    () =>
      portfolioFilter === 'All'
        ? portfolio
        : portfolio.filter((p) => p.category === portfolioFilter),
    [portfolio, portfolioFilter]
  );

  const openProfileEditor = () => {
    setProfileDraft({
      ...profile,
      socialLinks: { ...profile.socialLinks },
    });
    setEditingProfile(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 720, 0.84);
      if (editingProfile) {
        setProfileDraft((prev) => ({ ...prev, profilePhoto: dataUrl }));
      } else {
        onUpdateProfile({ ...profile, profilePhoto: dataUrl });
        onNotify('Profile photo updated.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to upload photo.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileDraft.fullName.trim()) {
      onNotify('Please enter your name.', 'error');
      return;
    }
    onUpdateProfile({
      ...profileDraft,
      brandName: profileDraft.brandName.trim() || 'R7XF',
      fullName: profileDraft.fullName.trim(),
      title: profileDraft.title.trim(),
      bio: profileDraft.bio.trim(),
      location: profileDraft.location.trim(),
    });
    setEditingProfile(false);
    onNotify('Studio profile saved.');
  };

  const openNewSkill = () => {
    setSkillDraft({ id: '', name: '', category: 'Cinematography', level: 'Advanced' });
    setSkillModalOpen(true);
  };

  const openEditSkill = (skill: SkillItem) => {
    setSkillDraft({ ...skill });
    setSkillModalOpen(true);
  };

  const handleSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillDraft.name.trim()) {
      onNotify('Enter a skill name.', 'error');
      return;
    }
    onSaveSkill({
      ...skillDraft,
      id: skillDraft.id || createId('sk'),
      name: skillDraft.name.trim(),
    });
    setSkillModalOpen(false);
    onNotify(skillDraft.id ? 'Skill updated.' : 'Skill added.');
  };

  const openNewPortfolio = () => {
    setPortfolioDraft({
      id: '',
      title: '',
      category: 'Commercial',
      client: '',
      year: String(new Date().getFullYear()),
      format: '4K · 01:00',
      description: '',
      thumbnail: '',
      featured: false,
      links: { ...EMPTY_LINKS },
    });
    setPortfolioModalOpen(true);
  };

  const openEditPortfolio = (item: PortfolioItem) => {
    setPortfolioDraft({ ...item, links: { ...item.links } });
    setPortfolioModalOpen(true);
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1080, 0.8);
      setPortfolioDraft((prev) => ({ ...prev, thumbnail: dataUrl }));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to upload thumbnail.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handlePortfolioSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioDraft.title.trim()) {
      onNotify('Enter a project title.', 'error');
      return;
    }
    onSavePortfolio({
      ...portfolioDraft,
      id: portfolioDraft.id || createId('pf'),
      title: portfolioDraft.title.trim(),
      client: portfolioDraft.client.trim() || 'Independent',
      description: portfolioDraft.description.trim(),
      format: portfolioDraft.format.trim() || '4K',
    });
    setPortfolioModalOpen(false);
    onNotify(portfolioDraft.id ? 'Portfolio project updated.' : 'Project added to portfolio.');
  };

  return (
    <div className="space-y-10">
      {/* A. Profile & Bio Header */}
      <section className="bg-[#111114] border border-[#26262c] rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8 p-6 sm:p-8 items-stretch">
          <div className="flex flex-col justify-between gap-6 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-3">
                <span className="font-medium text-[#EF4444]">{profile.brandName || 'R7XF'}</span>
                {profile.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                      {profile.location}
                    </span>
                  </>
                )}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.02]">
                {profile.fullName}
              </h1>
              <p className="text-base sm:text-lg text-zinc-300 mt-2 font-medium">
                {profile.title}
              </p>
              <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed mt-4 max-w-2xl">
                {profile.bio}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#26262c]">
              <SocialLinkRow links={profile.socialLinks} />
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={openProfileEditor}
                  className={SECONDARY_BTN_CLASS}
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={openNewPortfolio}
                  className={PRIMARY_BTN_CLASS}
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Project</span>
                </button>
              </div>
            </div>
          </div>

          {/* Profile Portrait */}
          <div className="relative group rounded-xl overflow-hidden border border-[#26262c] bg-[#0b0b0e] aspect-square lg:aspect-auto lg:h-full min-h-[240px]">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <SafeImage
              src={profile.profilePhoto}
              alt={`${profile.fullName} portrait`}
              className="w-full h-full object-cover object-top"
              fallbackLabel="Upload profile photo"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-black/75 hover:bg-[#DC2626] border border-white/15 rounded-lg backdrop-blur-xs transition-colors cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Change Photo</span>
            </button>
          </div>
        </div>

        {/* Full-Width Live Studio Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#26262c] bg-[#0d0d10]">
          <div className="px-6 py-4 border-b lg:border-b-0 border-r border-[#26262c]">
            <div className="text-xs text-zinc-500">Portfolio Works</div>
            <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
              {portfolio.length}
            </div>
          </div>
          <div className="px-6 py-4 border-b lg:border-b-0 lg:border-r border-[#26262c]">
            <div className="text-xs text-zinc-500">Upcoming Shoots</div>
            <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
              {stats.upcomingShoots}
            </div>
          </div>
          <div className="px-6 py-4 border-r border-[#26262c]">
            <div className="text-xs text-zinc-500">Gear Tracked</div>
            <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
              {stats.gearCount}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-zinc-500">Net Cashflow</div>
            <div
              className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
                stats.netCashflow >= 0 ? 'text-white' : 'text-[#EF4444]'
              }`}
            >
              {formatCurrency(stats.netCashflow, profile.currency)}
            </div>
          </div>
        </div>
      </section>

      {/* B. My Skills Section */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#26262c]">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              My Skills
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Manage your core production, camera, and post-production specialties.
            </p>
          </div>
          <button type="button" onClick={openNewSkill} className={SECONDARY_BTN_CLASS}>
            <Plus className="h-4 w-4 text-[#DC2626]" />
            <span>Add Skill</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-4">
          {(['All', ...SKILL_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSkillFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                skillFilter === cat
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#111114] text-zinc-400 border border-[#26262c] hover:text-zinc-100 hover:border-[#3a3a43]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredSkills.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={<Film className="h-5 w-5" />}
              title="No skills listed here"
              description="Add your filmmaking, editing, color grading, or sound design capabilities."
              actionLabel="Add First Skill"
              onAction={openNewSkill}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
            {filteredSkills.map((skill) => (
              <div
                key={skill.id}
                className="group flex items-center justify-between gap-3 px-4 py-3 bg-[#111114] border border-[#26262c] hover:border-[#3a3a43] rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100 truncate">{skill.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5 truncate">
                    {skill.category} · {skill.level}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditSkill(skill)}
                    className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-[#1e1e23] cursor-pointer"
                    aria-label={`Edit ${skill.name}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ type: 'skill', id: skill.id, label: skill.name })
                    }
                    className="p-1.5 rounded text-zinc-400 hover:text-[#EF4444] hover:bg-[#1e1e23] cursor-pointer"
                    aria-label={`Delete ${skill.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* C. Portfolio & Social Media Gallery */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#26262c]">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Selected Portfolio
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Showcase film stills and thumbnails with direct links to YouTube, TikTok, Instagram, and Facebook.
            </p>
          </div>
          <button type="button" onClick={openNewPortfolio} className={PRIMARY_BTN_CLASS}>
            <Plus className="h-4 w-4" />
            <span>Add Work</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-4">
          {(['All', ...PORTFOLIO_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPortfolioFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                portfolioFilter === cat
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#111114] text-zinc-400 border border-[#26262c] hover:text-zinc-100 hover:border-[#3a3a43]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredPortfolio.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={<ImagePlus className="h-5 w-5" />}
              title="No portfolio works found"
              description="Upload a frame, add client details, and link your YouTube, TikTok, Instagram, or Facebook video."
              actionLabel="Add Portfolio Work"
              onAction={openNewPortfolio}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
            {filteredPortfolio.map((item, idx) => {
              const isHeroTile = portfolioFilter === 'All' && idx === 0 && filteredPortfolio.length >= 3;
              return (
                <article
                  key={item.id}
                  onClick={() => setLightboxItem(item)}
                  className={`group flex flex-col bg-[#111114] border border-[#26262c] hover:border-[#DC2626]/70 rounded-xl overflow-hidden transition-colors cursor-pointer ${
                    isHeroTile ? 'md:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden bg-[#0a0a0c] ${
                      isHeroTile ? 'aspect-[16/9] md:aspect-[21/9]' : 'aspect-[16/10]'
                    }`}
                  >
                    <SafeImage
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackLabel={item.title}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditPortfolio(item);
                        }}
                        className="p-2 rounded-lg bg-black/75 hover:bg-zinc-800 text-zinc-200 border border-white/15 cursor-pointer"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: 'portfolio', id: item.id, label: item.title });
                        }}
                        className="p-2 rounded-lg bg-black/75 hover:bg-[#DC2626] text-zinc-200 border border-white/15 cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col flex-1 p-5 justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="text-[#EF4444] font-medium">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.client}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.year}</span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white mt-1 leading-tight group-hover:text-[#EF4444] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                        {item.description || item.format}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#26262c]">
                      <span className="text-xs font-mono text-zinc-500 truncate">{item.format}</span>
                      <SocialLinkRow links={item.links} compact />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Profile Modal */}
      <Modal
        open={editingProfile}
        onClose={() => setEditingProfile(false)}
        title="Edit Studio Profile"
        subtitle="Changes save automatically to your computer."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Studio / Brand Name</label>
              <input
                type="text"
                value={profileDraft.brandName}
                onChange={(e) => setProfileDraft((p) => ({ ...p, brandName: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="R7XF"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Full Name</label>
              <input
                type="text"
                value={profileDraft.fullName}
                onChange={(e) => setProfileDraft((p) => ({ ...p, fullName: e.target.value }))}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Professional Title</label>
              <input
                type="text"
                value={profileDraft.title}
                onChange={(e) => setProfileDraft((p) => ({ ...p, title: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Videographer, Editor & Creative Director"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Currency Symbol</label>
              <select
                value={profileDraft.currency}
                onChange={(e) => setProfileDraft((p) => ({ ...p, currency: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="$">$ USD</option>
                <option value="€">€ EUR</option>
                <option value="£">£ GBP</option>
                <option value="Rs ">Rs PKR/INR</option>
                <option value="AED ">AED</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Location</label>
            <input
              type="text"
              value={profileDraft.location}
              onChange={(e) => setProfileDraft((p) => ({ ...p, location: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="City, Country"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>About Me / Bio</label>
            <textarea
              rows={4}
              value={profileDraft.bio}
              onChange={(e) => setProfileDraft((p) => ({ ...p, bio: e.target.value }))}
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          <div className="pt-4 border-t border-[#26262c]">
            <div className="text-xs font-medium text-zinc-300 mb-3">Studio Social Media Links</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SOCIAL_PLATFORMS.map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className={LABEL_CLASS}>{label}</label>
                  <input
                    type="text"
                    value={profileDraft.socialLinks[key]}
                    onChange={(e) =>
                      setProfileDraft((p) => ({
                        ...p,
                        socialLinks: { ...p.socialLinks, [key]: e.target.value },
                      }))
                    }
                    className={INPUT_CLASS}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Skill Modal */}
      <Modal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title={skillDraft.id ? 'Edit Skill' : 'Add Skill'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSkillSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Skill Name</label>
            <input
              type="text"
              value={skillDraft.name}
              onChange={(e) => setSkillDraft((s) => ({ ...s, name: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="e.g., Color Grading, FPV Drone, DaVinci Resolve"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={skillDraft.category}
                onChange={(e) =>
                  setSkillDraft((s) => ({ ...s, category: e.target.value as SkillCategory }))
                }
                className={INPUT_CLASS}
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Level</label>
              <select
                value={skillDraft.level}
                onChange={(e) =>
                  setSkillDraft((s) => ({
                    ...s,
                    level: e.target.value as SkillItem['level'],
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="Core">Core</option>
                <option value="Advanced">Advanced</option>
                <option value="Specialist">Specialist</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setSkillModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Skill
            </button>
          </div>
        </form>
      </Modal>

      {/* Portfolio Add/Edit Modal */}
      <Modal
        open={portfolioModalOpen}
        onClose={() => setPortfolioModalOpen(false)}
        title={portfolioDraft.id ? 'Edit Portfolio Work' : 'Add Portfolio Work'}
        subtitle="Upload a still or provide an image URL and add your direct social links."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handlePortfolioSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Project Title</label>
              <input
                type="text"
                value={portfolioDraft.title}
                onChange={(e) => setPortfolioDraft((p) => ({ ...p, title: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="e.g., Midnight Drive — Commercial"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={portfolioDraft.category}
                onChange={(e) =>
                  setPortfolioDraft((p) => ({
                    ...p,
                    category: e.target.value as PortfolioCategory,
                  }))
                }
                className={INPUT_CLASS}
              >
                {PORTFOLIO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Client</label>
              <input
                type="text"
                value={portfolioDraft.client}
                onChange={(e) => setPortfolioDraft((p) => ({ ...p, client: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Client or Brand"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Year</label>
              <input
                type="text"
                value={portfolioDraft.year}
                onChange={(e) => setPortfolioDraft((p) => ({ ...p, year: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="2026"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Format / Runtime</label>
              <input
                type="text"
                value={portfolioDraft.format}
                onChange={(e) => setPortfolioDraft((p) => ({ ...p, format: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="4K Anamorphic · 01:30"
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Thumbnail Image</label>
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              onChange={handleThumbnailUpload}
              className="hidden"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={portfolioDraft.thumbnail}
                onChange={(e) => setPortfolioDraft((p) => ({ ...p, thumbnail: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Paste image URL or upload from computer"
              />
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                className={SECONDARY_BTN_CLASS}
              >
                <Upload className="h-4 w-4" />
                <span>Upload Image</span>
              </button>
            </div>
            {portfolioDraft.thumbnail && (
              <div className="mt-3 relative h-36 w-full rounded-lg overflow-hidden border border-[#26262c]">
                <SafeImage
                  src={portfolioDraft.thumbnail}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPortfolioDraft((p) => ({ ...p, thumbnail: '' }))}
                  className="absolute top-2 right-2 p-1.5 rounded-md bg-black/80 text-white hover:bg-[#DC2626] cursor-pointer"
                  aria-label="Remove image"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>Description</label>
            <textarea
              rows={3}
              value={portfolioDraft.description}
              onChange={(e) => setPortfolioDraft((p) => ({ ...p, description: e.target.value }))}
              className={`${INPUT_CLASS} resize-y`}
              placeholder="Camera package, lighting approach, and creative goal..."
            />
          </div>

          <div className="pt-4 border-t border-[#26262c]">
            <div className="text-xs font-medium text-zinc-300 mb-3">
              Direct Video & Social Links
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SOCIAL_PLATFORMS.map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className={LABEL_CLASS}>{label} Link</label>
                  <input
                    type="text"
                    value={portfolioDraft.links[key]}
                    onChange={(e) =>
                      setPortfolioDraft((p) => ({
                        ...p,
                        links: { ...p.links, [key]: e.target.value },
                      }))
                    }
                    className={INPUT_CLASS}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setPortfolioModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Project
            </button>
          </div>
        </form>
      </Modal>

      {/* Fullscreen Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/92 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
          }}
        >
          <div className="w-full max-w-4xl bg-[#111114] border border-[#26262c] rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="relative bg-black shrink-0 max-h-[60vh] overflow-hidden">
              <SafeImage
                src={lightboxItem.thumbnail}
                alt={lightboxItem.title}
                className="w-full h-full max-h-[60vh] object-contain mx-auto"
                fallbackLabel={lightboxItem.title}
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute top-4 right-4 p-2 rounded-lg bg-black/75 hover:bg-[#DC2626] text-white border border-white/15 cursor-pointer transition-colors"
                aria-label="Close lightbox"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="text-[#EF4444] font-medium">{lightboxItem.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lightboxItem.client}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{lightboxItem.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{lightboxItem.format}</span>
                  </div>
                  <h3 className="font-display text-3xl font-bold text-white mt-1">
                    {lightboxItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const current = lightboxItem;
                    setLightboxItem(null);
                    openEditPortfolio(current);
                  }}
                  className={SECONDARY_BTN_CLASS}
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              </div>
              {lightboxItem.description && (
                <p className="text-sm text-zinc-300 leading-relaxed">{lightboxItem.description}</p>
              )}
              <div className="pt-4 border-t border-[#26262c] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-500">Watch or open project links:</span>
                <div className="flex flex-wrap items-center gap-2">
                  {SOCIAL_PLATFORMS.filter((p) => lightboxItem.links[p.key]?.trim()).map(
                    ({ key, label, Icon }) => (
                      <a
                        key={key}
                        href={normalizeUrl(lightboxItem.links[key])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#17171b] border border-[#2c2c34] hover:border-[#DC2626] hover:bg-[#DC2626] rounded-lg transition-colors"
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    )
                  )}
                  {SOCIAL_PLATFORMS.every((p) => !lightboxItem.links[p.key]?.trim()) && (
                    <span className="text-xs text-zinc-500">No social links attached yet.</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type === 'skill' ? 'Skill' : 'Portfolio Work'}?`}
        description={`"${deleteTarget?.label}" will be permanently removed from your local studio workspace.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'skill') {
            onDeleteSkill(deleteTarget.id);
            onNotify('Skill removed.');
          } else {
            onDeletePortfolio(deleteTarget.id);
            onNotify('Portfolio work removed.');
          }
        }}
      />
    </div>
  );
}
