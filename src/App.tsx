import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SkillSwapProvider } from './context/SkillSwapContext';
import { LandingPage } from './components/LandingPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import { WorkspaceTab } from './types';

function SkillSwapAppContent() {
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [vedhaOpen, setVedhaOpen] = useState(false);
  const [vedhaPrompt, setVedhaPrompt] = useState<string | undefined>(undefined);

  const enterWorkspace = (tab: WorkspaceTab = 'dashboard') => {
    setActiveTab(tab);
    setView('workspace');
  };

  const openVedhaFromLanding = () => {
    setActiveTab('dashboard');
    setView('workspace');
    setVedhaPrompt('Recommend skills for my Skill DNA and check open calendar slots.');
    setVedhaOpen(true);
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'landing' ? (
        <motion.div
          key="landing-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <LandingPage
            onEnterWorkspace={enterWorkspace}
            onOpenVedha={openVedhaFromLanding}
          />
        </motion.div>
      ) : (
        <motion.div
          key="workspace-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <WorkspaceShell
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onBackToLanding={() => setView('landing')}
            vedhaOpen={vedhaOpen}
            setVedhaOpen={setVedhaOpen}
            vedhaPrompt={vedhaPrompt}
            setVedhaPrompt={setVedhaPrompt}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <SkillSwapAppContent />
    </SkillSwapProvider>
  );
}
