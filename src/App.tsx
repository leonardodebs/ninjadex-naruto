/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useCallback, useRef, memo, lazy, Suspense } from 'react';
import { Search, Shield, Zap, Wind, Flame, Droplets, Mountain, Skull, Star, Info, Users, ArrowRightLeft, Eye, X, Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { NINJAS, VILLAGES, ELEMENTS, DOJUTSUS, RARITIES } from './data/ninjas';
import { Ninja, Village, Element, Dojutsu, Rarity } from './types';
import { initAnalytics } from './analytics';
import CookieConsent from './components/CookieConsent';
import { DEFAULT_TITLE, DEFAULT_DESC, SITE_URL, slugify, semAcento, jsonLd, setMeta } from './seo';
import { temaEscuroSalvo, salvarTema } from './tema';
import { useJanela } from './useJanela';

// Carregado sob demanda: isola o recharts (grafico) do bundle inicial.
const SharinganMode = lazy(() => import('./components/SharinganMode'));

// --- Components ---

const ElementBadge: React.FC<{ element: Element }> = ({ element }) => {
  const icons: Record<Element, React.ReactNode> = {
    'Fogo': <Flame size={12} />,
    'Vento': <Wind size={12} />,
    'Relâmpago': <Zap size={12} />,
    'Terra': <Mountain size={12} />,
    'Água': <Droplets size={12} />,
    'Madeira': <Shield size={12} />,
    'Escuridão': <Skull size={12} />,
  };

  const colors: Record<Element, string> = {
    'Fogo': 'bg-red-100 text-red-800 border-red-200',
    'Vento': 'bg-green-100 text-green-800 border-green-200',
    'Relâmpago': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Terra': 'bg-amber-100 text-amber-800 border-amber-200',
    'Água': 'bg-blue-100 text-blue-800 border-blue-200',
    'Madeira': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Escuridão': 'bg-purple-100 text-purple-800 border-purple-200',
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${colors[element]}`}>
      {icons[element]}
      {element}
    </span>
  );
};

const DojutsuBadge: React.FC<{ dojutsu: Dojutsu }> = ({ dojutsu }) => {
  const colors: Record<Dojutsu, string> = {
    'Sharingan': 'bg-red-600 text-white border-red-700',
    'Mangekyō Sharingan': 'bg-red-900 text-white border-red-950',
    'Rinnegan': 'bg-purple-600 text-white border-purple-700',
    'Byakugan': 'bg-blue-100 text-blue-900 border-blue-200',
    'Rinne-Sharingan': 'bg-rose-800 text-white border-rose-950',
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-black border uppercase tracking-widest shadow-sm ${colors[dojutsu]}`}>
      <Eye size={10} />
      {dojutsu}
    </span>
  );
};

const StatBar = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-xs font-bold uppercase tracking-tight text-current/75">
      <span>{label}</span>
      <span>{value}%</span>
    </div>
    <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
      <motion.div 
        initial={{ scaleX: 0 }}
        animate={{ scaleX: value / 100 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className={`h-full w-full origin-left ${color}`} 
      />
    </div>
  </div>
);

/**
 * Card da grade. Fica em memo, com callbacks estaveis, para que abrir ou fechar
 * a ficha nao renderize de novo os 81 cards.
 */
const NinjaCard = memo<{ 
  ninja: Ninja; 
  onOpen: (ninja: Ninja) => void; 
  isSelectedForComparison: boolean;
  onCompareToggle: (id: number) => void;
  isDarkMode: boolean;
}>(({ ninja, onOpen, isSelectedForComparison, onCompareToggle, isDarkMode }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onOpen(ninja)}
      className={`group relative border-2 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-[translate,box-shadow] duration-300 flex flex-col cursor-pointer ${
        isDarkMode 
          ? 'bg-stone-900 border-stone-700 text-stone-100' 
          : 'bg-[#fdfcf0] border-stone-300 text-stone-900'
      } ${
        isSelectedForComparison ? 'border-red-600 ring-4 ring-red-100' : ''
      }`}
    >
      {/* Paper Texture Overlay */}
      <div className={`absolute inset-0 opacity-10 pointer-events-none bg-[url('/assets/paper-texture.svg')] ${isDarkMode ? 'invert' : ''}`} />
      
      {/* Rarity Badge */}
      <div className="absolute top-2 left-2 z-10">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-white text-sm shadow-md ${
          ninja.rarity === 'S' ? 'bg-red-600 animate-pulse' :
          ninja.rarity === 'A' ? 'bg-orange-700' :
          ninja.rarity === 'B' ? 'bg-blue-600' : 'bg-stone-500'
        }`}>
          {ninja.rarity}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="absolute top-2 right-2 z-10 flex gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCompareToggle(ninja.id);
          }}
          className={`p-2 rounded-full transition-all shadow-md ${
            isSelectedForComparison 
              ? 'bg-red-600 text-white' 
              : isDarkMode 
                ? 'bg-stone-800 text-stone-400 hover:text-red-500' 
                : 'bg-white/80 text-stone-600 hover:text-red-600'
          }`}
          title="Comparar"
          aria-label={`Comparar ${ninja.name}`}
          aria-pressed={isSelectedForComparison}
        >
          <ArrowRightLeft size={16} />
        </button>
      </div>
      
      {/* Card Header */}
      <div className={`p-4 pt-12 flex justify-between items-start border-b ${isDarkMode ? 'border-stone-700 bg-stone-800/50' : 'border-stone-200 bg-stone-50/50'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full border-2 overflow-hidden shrink-0 shadow-inner ${isDarkMode ? 'border-stone-600 bg-stone-700' : 'border-stone-300 bg-stone-200'}`}>
            {/* Schema SEO para Personagem (Repetido caso abra a página com ele aberto, ajuda a forçar a leitura do Modal) */}
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "FictionalCharacter",
              "name": ninja.name,
              "description": ninja.description,
              "image": `${SITE_URL}${ninja.image}`,
              "memberOf": {
                "@type": "Organization",
                "name": ninja.village
              },
              "knowsAbout": ninja.jutsus
            })}} />
            <img 
              src={ninja.image} 
              alt={`Avatar oficial reduzido do personagem ${ninja.name} de Naruto`}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={(e) => {
                const t = e.target as HTMLImageElement;
                t.onerror = null;
                t.src = '/assets/placeholder.svg';
              }}
            />
          </div>
          <div>
            {/*
              Link real (<a href>) em vez de so onClick: e por ele que o Googlebot
              descobre a pagina do personagem quando renderiza o JS, e e o que
              permite abrir em nova aba. No clique simples o padrao e cancelado e
              quem abre o modal e o onClick do card.
            */}
            <a
              href={`/ninja/${slugify(ninja.name)}`}
              onClick={(e) => {
                const novaAba = e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0;
                if (novaAba) e.stopPropagation();
                else e.preventDefault();
              }}
              className="no-underline hover:underline"
            >
              <h3 className={`text-lg font-serif font-bold leading-tight ${isDarkMode ? 'text-stone-100' : 'text-stone-800'}`}>{ninja.name}</h3>
            </a>
            <p className={`text-xs font-mono uppercase tracking-[0.2em] ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>ID: #{ninja.id.toString().padStart(4, '0')}</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold text-white uppercase tracking-widest ${VILLAGES.find(v => v.id === ninja.village)?.color || 'bg-stone-500'}`}>
          {ninja.village}
        </div>
      </div>

      {/* Image Section */}
      <div className={`relative aspect-square overflow-hidden ${isDarkMode ? 'bg-stone-800' : 'bg-stone-200'}`}>
        <img 
          src={ninja.image} 
          alt={ninja.name}
          className="w-full h-full object-contain p-4 grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `/assets/placeholder.svg`;
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent flex flex-col gap-2">
          {ninja.dojutsus && (
            <div className="flex flex-wrap gap-1 justify-start">
              {ninja.dojutsus.map(d => <DojutsuBadge key={d} dojutsu={d} />)}
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            {ninja.elements.map(el => <ElementBadge key={el} element={el} />)}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4 flex-grow flex flex-col">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-black px-2 py-0.5 rounded border-2 ${ninja.rank === 'Kage' ? (isDarkMode ? 'border-red-400 text-red-400' : 'border-red-700 text-red-700') : isDarkMode ? 'border-stone-600 text-stone-400' : 'border-stone-800 text-stone-800'} uppercase`}>
            {ninja.rank}
          </span>
          <div className={`h-px flex-grow ${isDarkMode ? 'bg-stone-700' : 'bg-stone-200'}`} />
        </div>

        <div className="space-y-3 pt-2">
          <StatBar label="Ninjutsu" value={ninja.stats.ninjutsu} color="bg-red-600" />
          <StatBar label="Taijutsu" value={ninja.stats.taijutsu} color="bg-orange-500" />
          <StatBar label="Genjutsu" value={ninja.stats.genjutsu} color="bg-indigo-600" />
        </div>
      </div>

      {/* Footer Decoration */}
      <div className={`h-2 w-full mt-auto ${isDarkMode ? 'bg-red-900' : 'bg-stone-800'}`} />
    </motion.div>
  );
});

const ExpandedNinjaCard: React.FC<{ 
  ninja: Ninja; 
  onClose: () => void; 
  onNavigate: (id: number) => void;
  allNinjas: Ninja[];
  isDarkMode: boolean;
}> = ({ ninja, onClose, onNavigate, allNinjas, isDarkMode }) => {
  const mentor = ninja.mentorId ? allNinjas.find(n => n.id === ninja.mentorId) : null;
  const disciples = allNinjas.filter(n => n.mentorId === ninja.id);

  const janela = useRef<HTMLDivElement>(null);
  useJanela(janela, onClose, ninja.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-stone-900/90"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        ref={janela}
        role="dialog"
        aria-modal="true"
        aria-label={`Ficha de ${ninja.name}`}
        tabIndex={-1}
        className={`outline-none relative w-full max-w-4xl max-h-[90vh] md:max-h-[85vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row border-4 ${
          isDarkMode ? 'bg-stone-900 border-stone-700 text-stone-100' : 'bg-[#fdfcf0] border-stone-800 text-stone-900'
        }`}
      >
        {/* Paper Texture Overlay */}
        <div className={`absolute inset-0 opacity-10 pointer-events-none bg-[url('/assets/paper-texture.svg')] ${isDarkMode ? 'invert' : ''}`} />

        {/* Action Buttons */}
        <div className="absolute top-4 right-4 md:top-6 md:right-6 z-10">
          <button 
            onClick={onClose}
            className={`p-2 rounded-full transition-colors shadow-lg ${
              isDarkMode ? 'bg-stone-800 text-stone-100 hover:bg-red-900' : 'bg-stone-800 text-white hover:bg-red-700'
            }`}
            title="Fechar"
            aria-label="Fechar ficha"
          >
            <X size={24} />
          </button>
        </div>

        {/* Left Side: Image & Basic Info */}
        <div className={`w-full md:w-2/5 h-64 md:h-auto relative flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-stone-800' : 'bg-stone-200'}`}>
          <img 
            src={ninja.image} 
            alt={ninja.name}
            className="max-w-full max-h-full object-contain p-4 md:p-8"
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `/assets/placeholder.svg`;
            }}
          />
          <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
            <div className="flex flex-wrap gap-2 mb-4">
              {ninja.elements.map(el => (
                <div key={el} className="flex items-center gap-1.5 px-2 py-1 rounded bg-black/50 border border-white/10 text-xs font-bold text-white uppercase tracking-wider">
                  {el === 'Fogo' && <Flame size={12} />}
                  {el === 'Vento' && <Wind size={12} />}
                  {el === 'Relâmpago' && <Zap size={12} />}
                  {el === 'Terra' && <Mountain size={12} />}
                  {el === 'Água' && <Droplets size={12} />}
                  {el === 'Madeira' && <Shield size={12} />}
                  {el === 'Escuridão' && <Skull size={12} />}
                  <span>{el}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mb-3">
              <div className={`w-12 h-12 rounded-full border-2 overflow-hidden shrink-0 ${isDarkMode ? 'border-stone-600 bg-stone-700' : 'border-white/50 bg-stone-800'}`}>
                <img src={ninja.image} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className={`px-4 py-1 rounded-full text-xs font-bold text-white uppercase tracking-widest ${VILLAGES.find(v => v.id === ninja.village)?.color || 'bg-stone-500'}`}>
                {ninja.village}
              </div>
            </div>
            <h2 className="text-4xl font-serif font-black text-white leading-tight">{ninja.name}</h2>
            <p className="text-xs font-mono uppercase tracking-[0.3em] text-stone-300 mt-1">Dossiê de Rank {ninja.rarity} • #{ninja.id.toString().padStart(4, '0')}</p>
          </div>
        </div>

        {/* Right Side: Detailed Stats & Description */}
        <div key={ninja.id} role="region" aria-label={`Dados de ${ninja.name}`} tabIndex={0} className={`w-full md:w-3/5 flex-1 p-6 md:p-12 space-y-6 md:space-y-8 overflow-y-auto ${
          isDarkMode 
            ? 'bg-gradient-to-br from-stone-900 via-stone-800 to-stone-950' 
            : 'bg-gradient-to-br from-[#fdfcf0] via-[#f7f5e8] to-[#eaddcf]'
        }`}>
          <div className="flex items-center gap-4 pr-10 md:pr-12">
            <span className={`text-sm font-black px-4 py-1 rounded border-2 ${ninja.rank === 'Kage' ? (isDarkMode ? 'border-red-400 text-red-400' : 'border-red-700 text-red-700') : isDarkMode ? 'border-stone-600 text-stone-400' : 'border-stone-800 text-stone-800'} uppercase`}>
              {ninja.rank}
            </span>
            <div className={`h-px flex-grow ${isDarkMode ? 'bg-stone-700' : 'bg-stone-200'}`} />
            <div className="flex flex-wrap gap-2 justify-end">
              {ninja.dojutsus && ninja.dojutsus.map(d => <DojutsuBadge key={d} dojutsu={d} />)}
              {ninja.elements.map(el => <ElementBadge key={el} element={el} />)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mentor && (
              <button type="button" onClick={() => onNavigate(mentor.id)} className={`text-left p-4 rounded-xl border cursor-pointer transition-all group ${
                isDarkMode ? 'bg-stone-800 border-stone-700 hover:bg-red-900/20 hover:border-red-900' : 'bg-stone-100 border-stone-200 hover:bg-red-50 hover:border-red-200'
              }`}>
                <p className={`text-xs font-mono uppercase mb-2 ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Mestre</p>
                <div className="flex items-center gap-3">
                  <img src={mentor.image} alt="" className={`w-10 h-10 shrink-0 rounded-full object-contain ${isDarkMode ? 'bg-stone-700' : 'bg-stone-200'}`} referrerPolicy="no-referrer" />
                  <p className={`font-serif font-bold group-hover:text-red-600 ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{mentor.name}</p>
                </div>
              </button>
            )}
            {disciples.length > 0 && (
              <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-stone-100 border-stone-200'}`}>
                <p className={`text-xs font-mono uppercase mb-2 ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Discípulos</p>
                <div className="flex flex-wrap gap-2">
                  {disciples.map(d => (
                    <button type="button" key={d.id} title={d.name} aria-label={`Abrir ficha de ${d.name}`} onClick={() => onNavigate(d.id)} className="rounded-full cursor-pointer transition-transform hover:scale-110">
                      <img src={d.image} alt="" loading="lazy" className={`h-10 w-10 rounded-full ring-2 object-cover ${isDarkMode ? 'ring-stone-800 bg-stone-700' : 'ring-white bg-stone-200'}`} referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h4 className={`text-xs font-mono uppercase tracking-widest border-b pb-2 ${isDarkMode ? 'text-stone-400 border-stone-700' : 'text-stone-600 border-stone-200'}`}>Descrição do Alvo</h4>
            <p className={`text-lg font-serif italic leading-relaxed ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
              {ninja.description}
            </p>
          </div>

          <div className="space-y-4">
            <h4 className={`text-xs font-mono uppercase tracking-widest border-b pb-2 flex items-center gap-2 ${isDarkMode ? 'text-stone-400 border-stone-700' : 'text-stone-600 border-stone-200'}`}>
              <Zap size={14} /> Principais Jutsus
            </h4>
            <div className="flex flex-wrap gap-2">
              {ninja.jutsus.map((jutsu, idx) => (
                <span 
                  key={idx}
                  className={`px-3 py-1.5 rounded-lg text-sm font-serif border shadow-sm ${
                    isDarkMode ? 'bg-stone-800 text-stone-200 border-stone-700' : 'bg-stone-800 text-stone-100 border-stone-700'
                  }`}
                >
                  {jutsu}
                </span>
              ))}
            </div>
          </div>

          <div className={`space-y-6 p-4 sm:p-6 rounded-2xl border ${isDarkMode ? 'bg-stone-800/50 border-stone-700' : 'bg-stone-50 border-stone-200'}`}>
            <h4 className={`text-xs font-mono uppercase tracking-widest ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Capacidades de Combate</h4>
            <div className="grid grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-4">
              <StatBar label="Ninjutsu" value={ninja.stats.ninjutsu} color="bg-red-600" />
              <StatBar label="Taijutsu" value={ninja.stats.taijutsu} color="bg-orange-500" />
              <StatBar label="Genjutsu" value={ninja.stats.genjutsu} color="bg-indigo-600" />
              <StatBar label="Força" value={ninja.stats.strength} color={isDarkMode ? 'bg-stone-600' : 'bg-stone-800'} />
              <StatBar label="Inteligência" value={ninja.stats.intelligence} color="bg-emerald-600" />
              <StatBar label="Velocidade" value={ninja.stats.speed} color="bg-yellow-500" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

/** Personagem da URL atual (/ninja/<slug>), se houver. */
const ninjaDaUrl = (): Ninja | undefined => {
  const slug = window.location.pathname.match(/^\/ninja\/([^/]+)\/?$/)?.[1];
  return slug ? NINJAS.find(n => slugify(n.name) === slug) : undefined;
};

/** Titulo, descricao e canonical do personagem, ou da home quando nao ha ficha. */
const metaDaPagina = (ninja?: Ninja): void => {
  if (!ninja) return setMeta(DEFAULT_TITLE, DEFAULT_DESC, `${SITE_URL}/`);
  setMeta(
    `${ninja.name} | NinjaDex - Naruto Shippuden`,
    `${ninja.name}: ${ninja.description} Aldeia: ${ninja.village}. Jutsus: ${ninja.jutsus.slice(0, 3).join(', ')}.`,
    `${SITE_URL}/ninja/${slugify(ninja.name)}`
  );
};

export default function App() {
  // Todas as imagens sao self-hostadas em /assets/ninjas. Sem proxy externo.
  const ninjas = useMemo(() => NINJAS, []);

  const [search, setSearch] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(temaEscuroSalvo);
  const [activeVillage, setActiveVillage] = useState<Village | 'All'>('All');
  const [activeDojutsu, setActiveDojutsu] = useState<Dojutsu | 'All'>('All');
  const [activeRarity, setActiveRarity] = useState<Rarity | 'All'>('All');
  const [selectedNinjaId, setSelectedNinjaId] = useState<number | null>(null);
  const [comparisonIds, setComparisonIds] = useState<number[]>([]);
  const [isChidoriMode, setIsChidoriMode] = useState(false);
  const typedKeys = useRef('');
  const [reopenConsent, setReopenConsent] = useState(false);

  useEffect(() => {
    // Recarrega o GA apenas se o consentimento ja foi concedido antes.
    initAnalytics();
  }, []);

  useEffect(() => {
    // A classe no <html> leva o tema para a barra de rolagem.
    document.documentElement.classList.toggle('escuro', isDarkMode);
  }, [isDarkMode]);

  const alternarTema = () => {
    salvarTema(!isDarkMode);
    setIsDarkMode(!isDarkMode);
  };

  // true entre pedir a volta no historico e o navegador avisar que voltou.
  const fechando = useRef(false);

  const openNinja = useCallback((ninja: Ninja) => {
    // `passos` conta quantas fichas foram abertas desde a pagina de entrada.
    const passos = (window.history.state?.passos ?? 0) + 1;
    fechando.current = false;
    setSelectedNinjaId(ninja.id);
    window.history.pushState({ passos }, '', `/ninja/${slugify(ninja.name)}`);
    metaDaPagina(ninja);
  }, []);

  // Fechar volta no historico, em vez de criar uma entrada nova. Assim o botao
  // Voltar do navegador nao abre de novo a ficha que acabou de ser fechada.
  const closeNinja = useCallback(() => {
    if (fechando.current) return;
    const passos = window.history.state?.passos ?? 0;
    setSelectedNinjaId(null);
    metaDaPagina();
    if (passos > 0) {
      fechando.current = true;
      window.history.go(-passos);
    } else {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    const sincronizar = () => {
      const ninja = ninjaDaUrl();
      setSelectedNinjaId(ninja?.id ?? null);
      metaDaPagina(ninja);
    };
    const aoVoltar = () => {
      // Quem entrou direto por uma ficha volta para ela: troca pela home.
      if (fechando.current) window.history.replaceState({}, '', '/');
      fechando.current = false;
      sincronizar();
    };
    sincronizar();
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      typedKeys.current = (typedKeys.current + e.key).slice(-7);
      if (typedKeys.current.toLowerCase() === 'chidori') {
        setIsChidoriMode(true);
        setTimeout(() => setIsChidoriMode(false), 5000);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredNinjas = useMemo(() => {
    const termo = semAcento(search.trim());
    return ninjas.filter(ninja => {
      const matchesSearch = semAcento(ninja.name).includes(termo);
      const matchesVillage = activeVillage === 'All' || ninja.village === activeVillage;
      const matchesRarity = activeRarity === 'All' || ninja.rarity === activeRarity;
      const matchesDojutsu = activeDojutsu === 'All' || (ninja.dojutsus && ninja.dojutsus.includes(activeDojutsu));
      return matchesSearch && matchesVillage && matchesRarity && matchesDojutsu;
    });
  }, [ninjas, search, activeVillage, activeRarity, activeDojutsu]);

  const selectedNinja = useMemo(() => 
    ninjas.find(n => n.id === selectedNinjaId), 
  [ninjas, selectedNinjaId]);

  const comparisonNinjas = useMemo(() => 
    ninjas.filter(n => comparisonIds.includes(n.id)),
  [ninjas, comparisonIds]);

  const toggleComparison = useCallback((id: number) => {
    setComparisonIds(prev => {
      if (prev.includes(id)) return prev.filter(i => i !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }, []);

  return (
    <div className={`min-h-screen transition-colors duration-500 font-sans selection:bg-red-200 selection:text-red-900 ${
      isChidoriMode ? 'bg-blue-900 invert' : isDarkMode ? 'bg-stone-950 text-stone-100' : 'bg-[#f5f2ed] text-stone-900'
    }`}>
      {/* Background Texture */}
      <div className={`fixed inset-0 opacity-[0.03] pointer-events-none bg-[url('/assets/paper-texture.svg')] ${isDarkMode ? 'invert' : ''}`} />

      {/* Header */}
      <header className="relative pt-12 pb-8 px-4 max-w-7xl mx-auto text-center space-y-8">
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={alternarTema}
            aria-label={isDarkMode ? 'Usar tema claro' : 'Usar tema escuro'}
            title={isDarkMode ? 'Usar tema claro' : 'Usar tema escuro'}
            className={`p-3 rounded-2xl transition-all shadow-lg border-2 ${
              isDarkMode 
                ? 'bg-stone-800 border-stone-700 text-yellow-500 hover:bg-stone-700' 
                : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <h1 className={`text-6xl md:text-8xl font-serif font-black uppercase tracking-tighter flex items-center justify-center gap-4 ${isDarkMode ? 'text-stone-100' : 'text-stone-800'}`}>
            <span className="text-red-700">Ninja</span>dex
          </h1>
          <p className={`font-mono text-xs uppercase tracking-[0.4em] ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Livro Bingo • Registro Oficial de Shinobis</p>
        </motion.div>

        {/* Search & Filter Section */}
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="relative group">
            <Search className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isDarkMode ? 'text-stone-400 group-focus-within:text-red-500' : 'text-stone-600 group-focus-within:text-red-600'}`} size={20} />
            <input
              type="text"
              placeholder="Buscar ninja pelo nome..."
              aria-label="Buscar ninja pelo nome"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-12 pr-12 py-4 border-2 rounded-2xl shadow-sm focus:ring-4 outline-none transition-all font-serif text-lg ${
                isDarkMode 
                  ? 'bg-stone-900 border-stone-800 text-stone-100 focus:ring-red-900/20 focus:border-red-900' 
                  : 'bg-white border-stone-200 text-stone-900 focus:ring-red-100 focus:border-red-600'
              }`}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className={`absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors ${
                  isDarkMode ? 'text-stone-400 hover:text-stone-300 hover:bg-stone-800' : 'text-stone-600 hover:text-stone-800 hover:bg-stone-100'
                }`}
                title="Limpar busca"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              <button 
                onClick={() => setActiveVillage('All')}
                aria-pressed={activeVillage === 'All'} 
                className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all border-2 ${
                  activeVillage === 'All' 
                    ? isDarkMode ? 'bg-stone-100 text-stone-900 border-stone-100' : 'bg-stone-800 text-white border-stone-800' 
                    : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700' : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                Todos
              </button>
              {VILLAGES.map((v) => (
                <button 
                  key={v.id} 
                  onClick={() => setActiveVillage(v.id)}
                aria-pressed={activeVillage === v.id} 
                  className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all border-2 ${
                    activeVillage === v.id 
                      ? `${v.color} text-white border-transparent` 
                      : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700' : 'bg-white text-stone-600 border-stone-200'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            
            <div className="flex flex-wrap justify-center gap-2">
              <button 
                onClick={() => setActiveRarity('All')}
                aria-pressed={activeRarity === 'All'} 
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                  activeRarity === 'All' 
                    ? 'bg-red-600 text-white border-red-600' 
                    : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800' : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                Ranks
              </button>
              {RARITIES.map((rarity) => (
                <button 
                  key={rarity} 
                  onClick={() => setActiveRarity(rarity)}
                aria-pressed={activeRarity === rarity} 
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                    activeRarity === rarity 
                      ? isDarkMode ? 'bg-stone-100 text-stone-900 border-stone-100' : 'bg-stone-800 text-white border-stone-800' 
                      : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700' : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  Rank {rarity}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <button 
                onClick={() => setActiveDojutsu('All')}
                aria-pressed={activeDojutsu === 'All'} 
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                  activeDojutsu === 'All' 
                    ? 'bg-purple-600 text-white border-purple-600' 
                    : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800' : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                Dōjutsu
              </button>
              {DOJUTSUS.map((dojutsu) => (
                <button 
                  key={dojutsu} 
                  onClick={() => setActiveDojutsu(dojutsu)}
                aria-pressed={activeDojutsu === dojutsu} 
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                    activeDojutsu === dojutsu 
                      ? isDarkMode ? 'bg-purple-100 text-purple-900 border-purple-100' : 'bg-purple-800 text-white border-purple-800' 
                      : isDarkMode ? 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700' : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {dojutsu}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative max-w-7xl mx-auto px-4 pb-24">
        {filteredNinjas.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredNinjas.map(ninja => (
              <NinjaCard
                key={ninja.id}
                ninja={ninja}
                onOpen={openNinja}
                isSelectedForComparison={comparisonIds.includes(ninja.id)}
                onCompareToggle={toggleComparison}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-24 text-center space-y-4">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${isDarkMode ? 'bg-stone-900 text-stone-800' : 'bg-stone-100 text-stone-300'}`}><Info size={40} /></div>
            <h2 className={`text-2xl font-serif font-bold ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Nenhum registro encontrado no Livro Bingo</h2>
          </motion.div>
        )}

        {/* Modals */}
        <AnimatePresence>
          {selectedNinja && (
            <ExpandedNinjaCard
              key="ficha"
              ninja={selectedNinja}
              onClose={closeNinja}
              onNavigate={(id) => { const n = ninjas.find(nj => nj.id === id); if (n) openNinja(n); }}
              allNinjas={ninjas}
              isDarkMode={isDarkMode}
            />
          )}
          {comparisonNinjas.length === 2 && (
            <Suspense key="comparacao" fallback={null}>
              <SharinganMode
                ninjas={comparisonNinjas}
                onClose={() => setComparisonIds([])}
                isDarkMode={isDarkMode}
              />
            </Suspense>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className={`border-t py-12 transition-colors ${isDarkMode ? 'border-stone-800 bg-stone-900/50' : 'border-stone-200 bg-stone-50/50'}`}>
        <div className="max-w-7xl mx-auto px-4 text-center space-y-4">
          <div className={`flex justify-center gap-6 ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>
            <Users size={20} />
            <ArrowRightLeft size={20} />
            <Eye size={20} />
          </div>
          <p className={`text-xs font-mono uppercase tracking-[0.3em] ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>Propriedade da Aliança Shinobi • Todos os direitos reservados</p>
          <nav className={`flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-mono uppercase tracking-[0.2em] ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>
            <a href="/privacidade.html" className="hover:text-red-600 transition-colors">Privacidade</a>
            <a href="/termos.html" className="hover:text-red-600 transition-colors">Termos</a>
            <button type="button" onClick={() => setReopenConsent(true)} className="uppercase hover:text-red-600 transition-colors">Preferências de cookies</button>
          </nav>
          <p className={`text-xs font-mono uppercase tracking-[0.3em] ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>
            Feito por Leonardo Debs com uso de IA
          </p>
        </div>
      </footer>

      <CookieConsent
        isDarkMode={isDarkMode}
        forceOpen={reopenConsent}
        onResolved={() => setReopenConsent(false)}
      />
    </div>
  );
}
