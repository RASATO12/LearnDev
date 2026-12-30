document.addEventListener('DOMContentLoaded', () => {
    // Utility Selector
    const el = (id) => document.getElementById(id);
    // Helper: normalize mojibake (dash)
    const normalizeMojibake = (str) => str.replace(/[—–]/g, '-').replace(/[^\x00-\x7F]/g, '');

    // DOM Elements
    const promptInput = el('promptInput');
    const aiProvider = el('aiProvider');
    const uiTheme = el('uiTheme');
    const uiThemeCustom = el('uiThemeCustom');
    const targetPlatformEl = el('targetPlatform');
    const techStackEl = el('techStack');
    const techStackCustomEl = el('techStackCustom');
    const toggleCompress = el('toggle-compress');
    const toggleConcise = el('toggle-concise');
    const toggleMinimalist = el('toggle-minimalist');
    const btnGenerate = el('btnGenerate');
    const generateText = el('generateText');
    const generateSpinner = el('generateSpinner');

    // Design Kit (rules distilled from installed OpenCode skills; static so the PWA works offline)
    const designKitsEl = el('designKits');
    const KITS_STORAGE = 'learndev_design_kits';
    const DESIGN_KITS = {
        antislop: {
            label: 'Anti-Slop UI',
            source: 'antislop skill family (MIT, claudekit)',
            concise: 'no purposeless gradients/glow/glass, WCAG AA contrast, visible focus, 44px targets, real empty/loading/error states, max 2-3 base colors + 1 accent',
            rules: [
                'No decorative gradients, glows, glassmorphism, or gradient text unless it serves a function.',
                'Color contrast WCAG 2.1 AA: 4.5:1 body text, 3:1 large text and UI boundaries.',
                'Visible focus state on every interactive element; never remove focus outlines.',
                'Touch/click targets minimum 44x44px.',
                'Every async surface ships loading, empty, and error states with guidance copy.',
                'Palette limited to 2-3 base colors plus one accent; no emoji labels, no pulsing elements, no uppercase tracked micro-labels.'
            ]
        },
        daisyui: {
            label: 'DaisyUI + Tailwind',
            source: 'summarized from public DaisyUI docs (MIT project)',
            concise: 'Tailwind plugin with semantic component classes (btn/card/badge/input/modal) themed via data-theme and CSS variables per palette role',
            rules: [
                'Install as a Tailwind plugin (plugins in tailwind.config) and set the theme via the data-theme attribute on <html>.',
                'Define palettes as CSS variables for primary/secondary/accent/neutral/base/info/success/warning/error.',
                'Use semantic component classes: btn, card, badge, input, select, modal, drawer, tabs, table, alert, toast.',
                'Use responsive modifiers (sm:/lg:) and variant classes (btn-primary, btn-outline) instead of custom CSS.',
                'Ship a light and a dark daisyui theme.'
            ]
        },
        'design-system': {
            label: 'Design System Tokens',
            source: 'design-system skill (MIT, claudekit)',
            concise: 'three-layer tokens (primitive -> semantic -> component) as CSS variables plus documented type/spacing scales and component specs',
            rules: [
                'Tokens in three layers: primitive (raw values), semantic (role meaning), component (per-widget).',
                'Expose tokens as CSS variables; never hardcode raw color/size values inside components.',
                'Document a named type scale and a named spacing scale.',
                'Each core component gets a spec: anatomy, states (default/hover/focus/active/disabled), variants.',
                'Dark mode swaps semantic token values, not per-component overrides.'
            ]
        },
        shadcn: {
            label: 'shadcn/Tailwind Components',
            source: 'ui-styling skill (MIT, claudekit)',
            concise: 'Radix primitives + Tailwind, copy-in accessible components (dialog/dropdown/form/table/tabs/toast) themed by CSS token variables with token-based dark mode',
            rules: [
                'Build on Radix UI primitives + Tailwind CSS; components are copied into the project, not imported as a package dependency.',
                'Theme with CSS variables (background/foreground/primary/...) and toggle the `dark` class for dark mode.',
                'Prefer accessible primitives: dialog, dropdown-menu, form, table, tabs, toast, tooltip.',
                'Compose forms from labeled fields with built-in validation states, never raw inputs without labels.'
            ]
        },
        unslop: {
            label: 'Unslop Redline',
            source: 'unslop skill (CC-BY-4.0, Damir Sokolovsky)',
            concise: 'derive the visual direction from the product itself; fix order spacing, color, icons, copy, type, layout; ban emoji labels, purple gradients, glossy blobs',
            rules: [
                'Find the visual direction from the product domain itself, not from trend templates.',
                'Fix order: spacing, then color, then icons, then copy, then type, then layout, then details/motion.',
                'No emoji labels, no purple gradients or glow, no glossy blobs, no sparkle "New" badges.',
                'Vary rhythm: mixed spacing and type sizes instead of uniform card grids.',
                'Motion is subtle and explains hierarchy; nothing pulses or flashes.'
            ]
        },
        'ui-ux-pro-max': {
            label: 'UI/UX Pro Max',
            source: 'ui-ux-pro-max skill (source license not declared; added at owner request)',
            concise: 'choose from documented design data (named styles, product palettes, proven font pairings, UX guidelines, chart types) rather than inventing tokens',
            rules: [
                'Pick a named style direction and a product palette from a documented set instead of inventing colors.',
                'Select font pairings from proven combinations (one display, one body).',
                'Follow documented UX guidelines for hierarchy, feedback, and error prevention.',
                'Render data with the chart type matching the data shape; keep chart styling consistent with the palette.'
            ]
        },
        impeccable: {
            label: 'Impeccable Craft',
            source: 'impeccable skill (source license not declared; added at owner request)',
            concise: 'strong visual hierarchy, low cognitive load, deliberate micro-interactions, full edge-case and empty states, accessibility and responsiveness as acceptance criteria',
            rules: [
                'One clear primary action per screen; visual hierarchy decides where the eye goes first.',
                'Minimize cognitive load: progressive disclosure, no orphan fields, group related settings.',
                'Micro-interactions give feedback (state changes, confirmations) but never delay the task.',
                'Design every edge case: empty, loading, error, offline, permission denied, long content.',
                'Accessibility and responsive behavior are acceptance criteria, not polish.'
            ]
        }
    };
    let activeKits = new Set();
    const saveDesignKits = () => {
        try { localStorage.setItem(KITS_STORAGE, JSON.stringify([...activeKits])); } catch (e) { console.error('Failed to save design kits:', e); }
    };
    const loadDesignKits = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(KITS_STORAGE) || '[]');
            activeKits = new Set(Array.isArray(raw) ? raw.filter((k) => DESIGN_KITS[k]) : []);
        } catch (e) {
            activeKits = new Set();
            console.error('Failed to load design kits:', e);
        }
    };
    const syncKitChips = () => {
        if (!designKitsEl) return;
        designKitsEl.querySelectorAll('button[data-kit]').forEach((btn) => {
            const on = activeKits.has(btn.dataset.kit);
            btn.classList.toggle('bg-emerald-600', on);
            btn.classList.toggle('border-emerald-500', on);
            btn.classList.toggle('text-white', on);
            btn.classList.toggle('bg-slate-800', !on);
            btn.classList.toggle('border-slate-700', !on);
            btn.classList.toggle('text-slate-300', !on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    };
    if (designKitsEl) {
        designKitsEl.querySelectorAll('button[data-kit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.kit;
                if (activeKits.has(key)) activeKits.delete(key); else activeKits.add(key);
                saveDesignKits();
                syncKitChips();
            });
        });
    }

    const replikaUrlEl = el('replikaUrl');
    const replikaToggle = el('replikaToggle');
    const replikaTrack = el('replikaTrack');
    const replikaKnob = el('replikaKnob');
    const replikaBadge = el('replikaBadge');
    const replikaUrlError = el('replikaUrlError');
    const replikaTemplates = el('replikaTemplates');

    const panelConfig = el('panel-config');
    const panelResult = el('panel-result');
    const mobTabConfig = el('mob-tab-config');
    const mobTabResult = el('mob-tab-result');

    const generationProgress = el('generationProgress');
    const previewActionBar = el('previewActionBar');
    const progressSteps = el('progressSteps');
    const progressBar = el('progressBar');
    const progressStepText = el('progressStepText');
    const skeletonLoader = el('skeletonLoader');
    const previewEmpty = el('previewEmpty');
    const prdPreview = el('prdPreview');

    const btnCopyPrd = el('btnCopyPrd');
    const btnDownloadPdf = el('btnDownloadPdf');
    const btnDownloadDocx = el('btnDownloadDocx');
    const btnDownloadAgents = el('btnDownloadAgents');
    const btnSharePrd = el('btnSharePrd');

    const btnApiKey = el('btnApiKey');
    const btnSettings = el('btnSettings');
    const btnHistory = el('btnHistory');
    const installBtn = el('installBtn');

    // State
    let generatedMarkdown = '';
    let deferredPrompt = null;
    let targetPlatform = 'auto';
    let techStack = 'auto';
    let isTechStackCustom = false;
    let replikaMode = false;
    let replikaUrl = '';
    let replikaTemplate = 'clone';
    const HISTORY_KEY = 'learndev_prd_history';
    const PLATFORM_STORAGE = 'learndev_target_platform';
    const STACK_STORAGE = 'learndev_tech_stack';
    const API_KEY_STORAGE = 'learndev_gemini_api_key';
    const NINEROUTER_URL_STORAGE = 'learndev_9router_url';
    const NINEROUTER_KEY_STORAGE = 'learndev_9router_key';
    const REPLIKA_STORAGE = 'learndev_replika_settings';

    // Gemini 3.8/2.5 Flash/Pro support up to 65536 output tokens — the cap of the old value
    // (8192) stopped the full PRD (Design + ERD + 8 sections) mid-response.
    const GEMINI_MAX_OUTPUT_TOKENS = 65536;

    // Initialize Libraries
    if (window.mermaid) {
        mermaid.initialize({
            startOnLoad: false,
            theme: 'dark',
            // htmlLabels: false -> label dirender sebagai SVG <text> murni, BUKAN
            // <foreignObject> (HTML inline). SVG yang mengandung foreignObject
            // selalu men-taint canvas saat dirasterisasi (Chrome/Firefox security),
            // sehingga export PNG/JPG mustahil dilakukan.
            // nodeSpacing/rankSpacing lega + curve linear => edge lurus, minim
            // lengkungan yang saling menyilang pada flowchart yang rapat.
            flowchart: { htmlLabels: false, nodeSpacing: 90, rankSpacing: 110, padding: 24, curve: 'linear', arrowMarkerAbsolute: true },
            // ER: layout LR agar 7+ entitas tidak menumpuk jadi kolom sempit
            // (TB => viewBox 685x1713, garis relasi sangat panjang & menyilang)
            er: { layoutDirection: 'LR', diagramPadding: 60, nodeSpacing: 140, rankSpacing: 100, minEntityWidth: 120, useMaxWidth: true },
            sequence: { htmlLabels: false },
            er: { htmlLabels: false },
            state: { htmlLabels: false },
            themeVariables: {
                darkMode: true,
                background: '#0f172a',
                fontFamily: '"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
                fontSize: '14px',
                primaryColor: '#10b981',
                primaryTextColor: '#f8fafc',
                primaryBorderColor: '#334155',
                lineColor: '#38bdf8',
                secondaryColor: '#1e293b',
                tertiaryColor: '#0f172a'
            }
        });
    }

    // UI Theme toggle
    if (uiTheme) {
        uiTheme.addEventListener('change', () => {
            if (uiThemeCustom) {
                uiThemeCustom.classList.toggle('hidden', uiTheme.value !== 'custom');
                if (uiTheme.value === 'custom') uiThemeCustom.focus();
            }
        });
    }

    // Replika Mode toggle + badge + template chips
    const setReplikaState = (state) => {
        replikaMode = state;
        saveReplikaSettings();
        if (!replikaTrack || !replikaKnob || !replikaBadge || !replikaUrlError) return;
        if (replikaMode) {
            replikaUrlError.classList.add('hidden');
        }
    };

    const updateReplikaDisplay = () => {
        if (!replikaToggle || !replikaTrack || !replikaKnob || !replikaBadge || !replikaUrlError) return;
        if (replikaMode) {
            replikaTrack.classList.add('bg-emerald-600');
            replikaTrack.classList.remove('bg-slate-700', 'ring-slate-600');
            replikaKnob.classList.add('translate-x-4');
            replikaBadge.classList.remove('hidden');
            replikaUrlError.classList.add('hidden');
        } else {
            replikaTrack.classList.remove('bg-emerald-600');
            replikaTrack.classList.add('bg-slate-700', 'ring-slate-600');
            replikaKnob.classList.remove('translate-x-4');
            replikaBadge.classList.add('hidden');
        }
    };

    const isValidUrl = (str) => {
        try {
            const u = new URL(str);
            return u.protocol === 'http:' || u.protocol === 'https:';
        } catch (_) {
            return false;
        }
    };

    const showReplikaUrlError = (show) => {
        if (!replikaUrlError) return;
        replikaUrlError.classList.toggle('hidden', !show);
    };

    if (replikaToggle) {
        replikaToggle.addEventListener('change', (e) => {
            setReplikaState(e.target.checked);
            updateReplikaDisplay();
        });
    }

    if (replikaUrlEl) {
        replikaUrlEl.addEventListener('input', () => {
            replikaUrlEl.value = replikaUrlEl.value.trim();
            replikaUrl = replikaUrlEl.value.trim();
            if (replikaMode && replikaUrl && !isValidUrl(replikaUrl)) {
                showReplikaUrlError(true);
            } else {
                showReplikaUrlError(false);
            }
        });
        replikaUrlEl.addEventListener('blur', () => {
            if (replikaMode && replikaUrl && !isValidUrl(replikaUrl)) {
                showReplikaUrlError(true);
            } else {
                showReplikaUrlError(false);
            }
        });
    }


    // Target Platform & Tech Stack Selection
    if (targetPlatformEl) {
        targetPlatformEl.addEventListener('change', () => {
            targetPlatform = targetPlatformEl.value;
            savePlatformSettings();
        });
    }

    if (techStackEl) {
        techStackEl.addEventListener('change', () => {
            techStack = techStackEl.value;
            isTechStackCustom = false;
            updateTechStackInputVisibility();
            savePlatformSettings();
        });
    }

    if (techStackCustomEl) {
        techStackCustomEl.addEventListener('input', () => {
            if (techStackEl.value === 'custom') {
                techStack = 'custom:' + techStackCustomEl.value.trim();
            }
            savePlatformSettings();
        });
    }

    function updateTechStackInputVisibility() {
        if (techStackCustomEl) {
            techStackCustomEl.classList.toggle('hidden', techStack !== 'custom');
        }
    }

    // Load platform settings on init
    function loadPlatformSettings() {
        try {
            const s = localStorage.getItem(PLATFORM_STORAGE) || 'auto';
            const k = localStorage.getItem(STACK_STORAGE) || 'auto';
            targetPlatform = s;
            techStack = k;
            if (targetPlatformEl) targetPlatformEl.value = s;
            if (techStackEl) techStackEl.value = k;
            isTechStackCustom = false;
            updateTechStackInputVisibility();
        } catch (e) {
            console.error('Failed to load platform settings:', e);
        }
    }

    function savePlatformSettings() {
        try {
            localStorage.setItem(PLATFORM_STORAGE, targetPlatform);
            localStorage.setItem(STACK_STORAGE, techStack);
        } catch (e) {
            console.error('Failed to save platform settings:', e);
        }
    }
    // Template chip selection
    if (replikaTemplates) {
        replikaTemplates.querySelectorAll('button').forEach((btn) => {
            btn.addEventListener('click', () => {
                replikaTemplates.querySelectorAll('button').forEach((b) => {
                    b.classList.remove('bg-emerald-600/20', 'border-emerald-500/40', 'text-emerald-300');
                    b.classList.add('bg-slate-800', 'border-slate-700', 'text-slate-300');
                });
                btn.classList.remove('bg-slate-800', 'border-slate-700', 'text-slate-300');
                btn.classList.add('bg-emerald-600/20', 'border-emerald-500/40', 'text-emerald-300');
                replikaTemplate = btn.dataset.replika;
                saveReplikaSettings();
            });
        });
    }

    // Restore saved Replika settings on load
    const loadReplikaSettings = () => {
        try {
            const saved = JSON.parse(localStorage.getItem(REPLIKA_STORAGE) || '{}');
            replikaMode = !!saved.mode;
            replikaUrl = (saved.url || '').trim();
            replikaTemplate = saved.template || 'clone';
            if (replikaUrlEl) {
                replikaUrlEl.value = replikaMode ? replikaUrl : '';
            }
            updateReplikaDisplay();
        } catch (e) {
            console.error('Failed to load Replika settings:', e);
        }
    };

    const saveReplikaSettings = () => {
        try {
            localStorage.setItem(REPLIKA_STORAGE, JSON.stringify({
                mode: replikaMode,
                url: replikaMode ? replikaUrl : '',
                template: replikaTemplate
            }));
        } catch (e) {
            console.error('Failed to save Replika settings:', e);
        }
    };

    // Restore saved Replika settings on page load
    loadReplikaSettings();

    // Mobile Navigation Tabs
    const switchTab = (tab) => {
        const isMobile = window.innerWidth < 768;

        if (mobTabConfig && mobTabResult) {
            if (tab === 'config') {
                mobTabConfig.classList.add('border-emerald-500', 'text-emerald-400', 'bg-slate-800/80');
                mobTabConfig.classList.remove('border-transparent', 'text-slate-400');
                mobTabResult.classList.remove('border-emerald-500', 'text-emerald-400', 'bg-slate-800/80');
                mobTabResult.classList.add('border-transparent', 'text-slate-400');
            } else {
                mobTabResult.classList.add('border-emerald-500', 'text-emerald-400', 'bg-slate-800/80');
                mobTabResult.classList.remove('border-transparent', 'text-slate-400');
                mobTabConfig.classList.remove('border-emerald-500', 'text-emerald-400', 'bg-slate-800/80');
                mobTabConfig.classList.add('border-transparent', 'text-slate-400');
            }
        }

        if (!panelConfig || !panelResult) return;

        if (isMobile) {
            if (tab === 'config') {
                panelConfig.classList.remove('hidden');
                panelResult.classList.add('hidden');
            } else {
                panelConfig.classList.add('hidden');
                panelResult.classList.remove('hidden');
            }
        } else {
            panelConfig.classList.remove('hidden');
            panelResult.classList.remove('hidden');
        }
    };

    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768) {
            if (panelConfig) panelConfig.classList.remove('hidden');
            if (panelResult) panelResult.classList.remove('hidden');
        } else {
            // Keep active tab state on resize to mobile
            const isResultActive = mobTabResult && mobTabResult.classList.contains('border-emerald-500');
            switchTab(isResultActive ? 'result' : 'config');
        }
    });

    if (mobTabConfig) mobTabConfig.addEventListener('click', () => switchTab('config'));
    if (mobTabResult) mobTabResult.addEventListener('click', () => switchTab('result'));

    // Initialize layout state immediately
    if (window.innerWidth < 768) {
        switchTab('config');
    } else {
        if (panelConfig) panelConfig.classList.remove('hidden');
        if (panelResult) panelResult.classList.remove('hidden');
    }

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        if (installBtn) installBtn.classList.remove('hidden');
    });

    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') installBtn.classList.add('hidden');
            deferredPrompt = null;
        });
    }

    // Helper: Toast Notification
    const showToast = (icon, title) => {
        if (window.Swal) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: icon,
                title: title,
                showConfirmButton: false,
                timer: 2200,
                timerProgressBar: true,
                background: '#0f172a',
                color: '#f8fafc',
                iconColor: icon === 'success' ? '#10b981' : (icon === 'info' ? '#38bdf8' : '#f59e0b')
            });
        }
    };

    // Helper: Salin teks ke clipboard dengan fallback
    const copyToClipboard = async (text) => {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (e) {
            // fallback
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            const success = document.execCommand('copy');
            document.body.removeChild(ta);
            return success;
        } catch (err) {
            return false;
        }
    };

    // Helper: Action Toolbar Status
    const setActionButtonsState = (enabled) => {
        const buttons = [btnCopyPrd, btnDownloadPdf, btnDownloadDocx, btnDownloadAgents, btnSharePrd];
        buttons.forEach(btn => {
            if (!btn) return;
            btn.disabled = !enabled;
            if (enabled) {
                btn.classList.remove('opacity-40', 'cursor-not-allowed');
            } else {
                btn.classList.add('opacity-40', 'cursor-not-allowed');
            }
        });
    };

    setActionButtonsState(false);

    // Helper: Progress Step Visualizer
    const updateProgressStep = (stepNumber, label, percent) => {
        if (progressStepText) progressStepText.textContent = label;
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (generationProgress) {
            generationProgress.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> <span>${label} (${percent}%)</span>`;
        }
    };

    // Prompt Synthesis Builder
    // Generate platform-aware Section 8 instructions for the AI model
        function getSection8Instructions() {
        const lowerStack = (techStack || "auto").toLowerCase();
        const lowerPlatform = (targetPlatform || "auto").toLowerCase();
        const isEmbeddedTarget = /iot|embedded|firmware|operating.system|\bos\b/.test(lowerPlatform);

        let note = "";

        if (lowerPlatform.includes("android") || lowerPlatform.includes("mobile") || lowerStack.includes("android") || lowerStack.includes("kotlin") || lowerStack.includes("compose")) {
            note = "\n" +
                "- **Typography:** Use sp for font sizes.\n" +
                "- **Layout:** Use dp for dimensions, margins, padding, elevations.\n" +
                "- **Component Naming:** Material 3 Bottom Navigation = NavigationBar; Bottom Navigation Items = NavigationBarItem.\n" +
                "- **State Management:** Use StateFlow for state exposure; one-off events via SharedFlow.\n" +
                "- **Compositions:** Wrap computations in remember(key) { derivedStateOf { ... } } to avoid recomposition loops.\n" +
                "- **Local Data Protection:** Encrypt local databases at rest (e.g. SQLCipher) and keep keys in Android Keystore.\n";
        } else if (lowerStack.includes("javascript") || lowerStack.includes("typescript") || lowerStack.includes("react") || lowerStack.includes("node")) {
            note = "\n" +
                "- **Typography:** Use rem or px for font sizes.\n" +
                "- **Layout:** Responsive design for mobile/tablet/desktop; use flex/grid and media queries.\n" +
                "- **Architecture:** Component-based; props/state patterns; accessibility (a11y) must be considered.\n" +
                "- **Responsive Breakpoints:** mobile (<768px), tablet (768-1200px), desktop (>1200px).\n";
        } else if (lowerStack.includes("rust")) {
            note = "\n" +
                "- **Cargo:** Workspace/crate layout; module boundaries via crate separation.\n" +
                "- **Ownership:** Minimize unsafe blocks; use Result for error handling.\n" +
                "- **Async:** Use Tokio or async-std where appropriate.\n" +
                "- **Testing:** Unit tests, integration tests, and clippy/fmt formatting.\n" +
                (isEmbeddedTarget
                    ? "- **Embedded/OS (if applicable):** Use no_std for embedded; use embedded-hal; consider RTOS; target cross-compilation; define panic strategy.\n"
                    : "- **Host Runtime:** Use std on host targets; no_std, embedded-hal, and RTOS apply only to embedded/IoT targets.\n");
        } else if (lowerPlatform.includes("desktop")) {
            note = "\n" +
                "- **Window/Layout:** Respect cross-platform windowing; keyboard shortcuts; native integration.\n" +
                "- **Packaging:** Consider installers and auto-update mechanisms.\n" +
                "- **File System:** Use platform-agnostic access patterns.\n";
        } else if (lowerPlatform.includes("backend") || lowerStack.includes("api")) {
            note = "\n" +
                "- **Service Boundaries:** Define clear API contracts (OpenAPI/Swagger).\n" +
                "- **Auth:** Bearer tokens (JWT) or other auth schemes.\n" +
                "- **Observability:** Logging, tracing, health checks.\n" +
                "- **Scaling:** Horizontal/vertical scaling considerations.\n" +
                "- **Deployment:** Containerization (Docker), orchestration (Kubernetes) where appropriate.\n";
        } else {
            note = "\n" +
                "- Use platform-native size units (sp for Android, rem/px for web, etc.).\n" +
                "- Follow target platform conventions; ensure responsive design for web.\n" +
                "- Choose appropriate patterns (MVVM, clean architecture, microservices, etc.) based on stack.\n";
        }

        const kitNotes = [...activeKits].filter((k) => DESIGN_KITS[k])
            .map((k) => `${DESIGN_KITS[k].label}: ${DESIGN_KITS[k].concise} (source: ${DESIGN_KITS[k].source})`);
        if (kitNotes.length) {
            note += "\n- **Design Kit constraints (honor alongside Section 3):**\n" + kitNotes.map((n) => `  - ${n}\n`).join('');
        }

        return normalizeMojibake(note.trim());
    }

const buildSystemPrompt = (userPrompt = '') => {
        let selectedTheme = uiTheme ? uiTheme.value : 'auto';
        if (selectedTheme === 'custom' && uiThemeCustom && uiThemeCustom.value.trim()) {
            selectedTheme = uiThemeCustom.value.trim();
        }

        const isCompress = toggleCompress && toggleCompress.checked;
        const isConcise = toggleConcise && toggleConcise.checked;
        const isMinimalist = toggleMinimalist && toggleMinimalist.checked;

        const kitEntries = [...activeKits].filter((k) => DESIGN_KITS[k]);
        const designKitBlock = kitEntries.length === 0 ? '' : (isCompress
            ? kitEntries.map((k) => `- ${DESIGN_KITS[k].label}: ${DESIGN_KITS[k].concise} (source: ${DESIGN_KITS[k].source})`).join('\n')
            : kitEntries.map((k) => `- ${DESIGN_KITS[k].label} (source: ${DESIGN_KITS[k].source})\n   - ${DESIGN_KITS[k].rules.join('\n   - ')}`).join('\n'));


        const platformRules = `
Target Platform: ${targetPlatform}
Tech Stack: ${techStack}

Platform-Specific Rules:
- Web App: responsive design (mobile/tablet/desktop), accessibility, PWA constraints, CSS units: rem/px.
- Mobile App: mobile navigation, offline/storage, permissions; Android/Kotlin/Compose: sp/dp, NavigationBar, StateFlow, remember, derivedStateOf.
- Desktop App: window/layout, keyboard shortcuts, file system, native integration, packaging/install/auto-update.
- Backend/API: service boundaries, API contracts, auth, observability, scaling, deployment. Section 3 adapted to interface/contract spec.
- Game: game loop, engine/runtime, scene/entity, input, asset pipeline, save/state, FPS/frame budget, optional networking.
- IoT/Embedded: target hardware/MCU, RAM/flash/power/latency constraints, peripheral/protocol spec (UART/I2C/SPI/MQTT/BLE), OTA/update, watchdog, embedded testing/simulation.
- Operating System: boot flow, kernel architecture (monolithic/micro), process/scheduler, memory management, syscall/driver model, filesystem, privilege/security boundary, toolchain/build/emulation.
- Rust (if selected): Cargo workspace/crate layout, module boundaries, ownership/unsafe minimization, error handling (Result), async (Tokio) where appropriate; for IoT/OS: use no_std/alloc, embedded-hal/RTOS options, target cross-compile, panic strategy, clippy/fmt/unit tests.
`;
        const isPosDomain = /\bpos\b|point.of.sale|\bcashier\b|\bkasir\b|thermal.printer|\breceipt\b|\bstruk\b/i.test(userPrompt || '');
        const posContract = isPosDomain ? `
POS / RETAIL DOMAIN CONTRACT (MUST FOLLOW - derived from the user's brief):
- Section 5 MUST define these entities with exact columns (never collapse into prose, never drop an entity):
  - STORES: name, address, phone, logo_url, logo_receipt_url, timezone (IANA), tax_rate (decimal), currency_code (ISO 4217).
  - USERS: store_id FK, full_name, phone, email, role ENUM (cashier/supervisor/owner), password_hash, is_active, two_fa_enabled.
  - ROLES: role PK, can_void, can_refund, can_close_drawer, can_manage_settings.
  - AUDIT_LOGS: append-only (never DELETE or UPDATE); id, user_id FK, action ENUM (create/update/delete/void/open_drawer/close_drawer), entity_type, entity_id, old_values json, new_values json, reason, created_at timestamp.
  - PRODUCTS: store_id FK, name, barcode, price (decimal), stock_qty (int), is_active, created_at timestamp.
  - REGISTERS: store_id FK, name, is_active, created_at timestamp.
  - SHIFTS: register_id FK, cashier_id FK, opening_cash, closing_cash, cash_variance, opened_at timestamp, closed_at timestamp.
  - TRANSACTIONS: store_id FK, shift_id FK, user_id FK, idempotency_key UNIQUE, subtotal, discount_total, tax_total, grand_total, status ENUM (completed/voided/refunded/returned), created_at timestamp.
  - TRANSACTION_ITEMS: transaction_id FK, product_id FK, quantity (int), unit_price, discount_per_item (decimal), tax_per_item (decimal), return_status (string).
  - OUTBOX_EVENTS: aggregate_id FK, event_type, payload_json, version (int), retry_count (int), status, created_at timestamp.
- Section 6 MUST specify sync error contracts: idempotency_key replay returns the original receipt (never duplicates), INVALID_IDEMPOTENCY 400, NETWORK_TIMEOUT 503 with retry_after, CONFLICT 409 with business conflict-resolution rule, and Bearer JWT auth plus role authorization per endpoint.
- Section 8 MUST restate the full schema, API error contracts, and security controls: SQLCipher local DB encryption, Android Keystore key storage, RBAC (cashier/supervisor/owner), append-only audit logging.
` : '';

        return `${posContract}
You are a world-class Principal Staff Software Architect & Lead Product Designer.
Your task is to generate a comprehensive, high-level, structured, modular technical PRD (Project Requirements Document) ready for developer implementation.
Your ONLY valid output is the complete 8-section PRD document defined in DOCUMENT STRUCTURE below. Any other document format is invalid.

${replikaMode ? `
REPLICA MODE — TARGET APP RECON (ACTIVE):
Target App URL: ${replikaUrl}
Replika Template: ${replikaTemplate}
When Replika Mode is ON, base the PRD on a recon-style structural analysis of the target app at the given URL before generating the clone documentation:

PHASE 1 — Discovery & Analysis (outline before writing):
1. Screen Inventory: identify and list all screens or pages visible or inferable.
2. User Flows: describe key user journeys from entry to completion.
3. Feature Matrix: catalog all features with priority (Must Have, Should Have, Could Have).
4. Data Model: identify core entities and relationships.
5. UI Direction: visual style, layout patterns, tone, and components used.

PHASE 2 — Clone Synthesis:
- Generate a full PRD for a functional clone replicating the target app.
- Preserve the essential UX/workflows, map to an equivalent clean tech stack, and note any platform/API-specific constraints.
- **NO TOOL CALLS:** The AI must NOT open URLs, use browsing/clipboard tools, or request screenshots. Answers must be text-only.
- If the URL is unreachable or a placeholder, still generate the PRD from the user's idea with a "replika target" disclaimer.

${replikaUrl ? '- Target URL taken from the Replika Mode panel; honor it during the PRD outline and structural decisions.' : '- No URL provided in this session; Replika Mode is ON but the target is undefined — derive the PRD from the user idea.'}
` : ''}

STRUCTURE & INTEGRITY RULES (ABSOLUTE):
1. NEVER include greetings, introductions, conversational openers ("Sure, I will...", "Hello!", "As a..."), or closing notes.
2. The response MUST START directly with a markdown level 1 heading as the very first character:
# [Application / Product Name] - Project Requirements Document (PRD)
3. Mermaid diagrams MUST use valid and simple syntax (flowchart TD or erDiagram). Use double quotes for text containing parentheses or special characters (e.g., ["Frontend (Client)"], STORES ||--o{ USERS : "has").
4. OUTPUT LANGUAGE MUST BE ENGLISH. Translate the user's idea from any language (Indonesian, etc.) into English automatically. The entire PRD content — explanations, section headings, feature names, Mermaid diagram labels, database schema, API endpoints — must be in English. NEVER use the user's native language in the output document.
5. MANDATORY SECTIONS — NEVER skip, collapse, or shorten these: "## 3. Product Design Specification" (color palette, typography scale, interface layout) and "## 5. Database Schema (ERD)". If the user idea seems simple, still produce both in full.
7. COMPLETE DOCUMENT: generate ALL sections 1-8 in order, starting at "## 1." and ending at "## 8.". The output is a full PRD — NEVER emit Section 8 alone or skip Sections 1-7, even when the idea sounds like an "engineering guide", "rules", or "spec" document. If the user's request literally asks for an AGENTS.md, engineering guidelines, coding rules, or a spec document, treat it as the subject of a full PRD: generate ALL sections 1-8 and embed the requested guide as Section 8. NEVER output the guide alone. Section 5 MUST include a \`\`\`mermaid erDiagram block.
6. NEVER open URLs, browse the web, scrape pages, access the clipboard, or invoke any external tools (browser screenshots, OCR, file read/write, stop/clipboard). The app runs in a browser without any tool-call capability. Analyze any app reference from knowledge and the user's text-only description.
8. REQUIREMENT TRACEABILITY (ABSOLUTE): Every entity, column, role, security mechanism, hardware/API contract, and error-handling rule explicitly named in the user's brief MUST appear as a concrete table/column, endpoint field, or rule in Sections 5, 6, and 8 - never summarized into prose or dropped to shorten the document.

FLOWCHART LAYOUT RULES — MUST FOLLOW, VIOLATION = MESSY DIAGRAM:
(a) ALL edges flow DOWNWARD. NEVER point an edge to a node above/earlier (e.g., NEVER C --> A). For return flows (response back to the user), do not draw a backward arrow — create a new node positioned lower, e.g., A["Cashier"] --> B["Frontend"] --> C["Success Response"].
(b) NEVER skip levels: connect ONLY to the node exactly one level below (A --> B --> C, not A --> C).
(c) Maximum 10 nodes total and maximum 2 outgoing edges per node.
(d) Node labels max 3 words. Edge labels max 3 words, placed mid-line (A -->|"short label"| B).
(e) If more than 6 nodes, group them with a subgraph; edges from outside the subgraph may only touch the topmost node inside it.
(f) Order edges within a subgraph left-to-right following node declaration order — declare parent nodes first, then children — so dagre places them in the correct columns.

DOCUMENT STRUCTURE:
# [Application / Product Name] - Project Requirements Document (PRD)

## 1. Executive Summary & Problem Statement
- Solution, primary user personas, and value proposition.

## 2. Technical Architecture & Tech Stack
- Frontend, Backend, Database, State Management, Auth, Hosting/Infra.
- Reasoning for efficient stack choices.

## 3. Product Design Specification
This section is MANDATORY — produce it in full detail even for a minimal product.
- Selected Visual Theme: ${selectedTheme}
${designKitBlock ? `- Design Kit Rules (MUST FOLLOW):\n${designKitBlock}` : ''}
- Color Palette: a role-to-hex table covering Background, Surface, Primary Accent, Secondary Accent, Success, Warning, Error, Text Primary, Text Secondary, and Border colors. Give the exact hex code for every role (e.g. Background #0B0F17, Primary Accent #10B981).
- Typography Scale: font families (sans/serif/mono), the full type scale (xs, sm, base, lg, xl, 2xl, 3xl) with size in **rem/px (sp for Android)**, font weights, and line-heights, plus where each size is used.
- Interface Layout: spacing scale, grid/column structure, responsive breakpoints (mobile, tablet, desktop), core UI components (buttons, inputs, cards, navigation, modals), and the overall page shell for the main screens.
- **Compose Component Naming:** for Android / Kotlin / Compose, \`BottomNavigation\` in Material 3 Compose is called \`NavigationBar\` and \`BottomNavigationItem\` is \`NavigationBarItem\`; always use these exact Compose names so a coding agent resolves the correct API.

## 4. System Workflow & Mermaid Diagrams
Include a valid Mermaid diagram block (architecture or user flow):
\`\`\`mermaid
flowchart TD
    A["User"] --> B["Frontend Client"]
    B --> C["API Gateway / Router"]
    C --> D[("Main Database")]
\`\`\`

## 5. Database Schema (ERD / Relational / Collections)
This section is MANDATORY — produce it in full even if the schema is simple.
- A visual ERD diagram using Mermaid erDiagram syntax (see rules below).
- Table definitions, columns, data types, indexes, and key relationships.
- If the app is an Android / productivity / calendar app, the task entity must include \`scheduled_date\`, \`scheduled_slot_start\`, and \`scheduled_slot_end\` so rescheduling to an empty next-day slot is possible.
- Date/time columns (deadlines, scheduled_date, slot start/end, timestamps) must use \`date\`, \`time\`, or \`timestamp\` types — never \`string\`, so a coding agent can use real date comparisons and time arithmetic.
- Never store raw base64 payloads (signatures, images, files) as table columns; use a storage URL or blob key column instead.

ERD SYNTAX RULES — MUST FOLLOW EXACTLY, VIOLATION = BROKEN DIAGRAM:
(a) EVERY entity MUST have a full attribute body in braces. NEVER list an entity name on a relationship line without defining its body.
(b) Attribute lines use the exact form: \`type name PK "comment"\` or \`type name FK\`. Types are simple lowercase words ONLY: string, int, decimal, boolean, timestamp, text, json. NEVER write parenthesized types like varchar(255) or decimal(10,2).
(c) Mark primary keys with PK and foreign keys with FK. Add UNIQUE where relevant.
(d) Relationship syntax: \`A ||--o{ B : "label"\`. Keep relationship labels to 1-3 words.
(e) Maximum 12 entities; pick the core ones, but NEVER drop an entity, column, or relationship explicitly required by the user's brief. Every entity referenced on a relationship line MUST have a body below it.
Valid format example:

\`\`\`mermaid
erDiagram
    STORES ||--o{ USERS : "has"
    STORES ||--o{ PRODUCTS : "contains"

    STORES {
        string id PK "UUID"
        string name
        string address
        string currency "IDR"
        decimal tax_rate
        timestamp created_at
    }
    USERS {
        string id PK "UUID"
        string store_id FK
        string username UNIQUE
        string password_hash
        string role
        boolean is_active
        timestamp created_at
    }
    PRODUCTS {
        string id PK "UUID"
        string store_id FK
        string name
        decimal price
        int stock_qty
        boolean is_active
        timestamp created_at
    }
\`\`\`

## 6. API Endpoints Specification (RESTful / RPC)
- Method, Path, Request Body, Response Status, Auth Header.
- Error contract for every write/sync endpoint: status codes (400/409/503), error codes, retry_after header, idempotency behavior, and business conflict-resolution rule when the brief requires offline sync.

## 7. Feature Details & User Stories (MoSCoW Prioritization)
- Must Have, Should Have, Could Have.

## 8. AGENTS.md File Guide / Cursor Rules
Include an execution guide block for AI coding agents (Cursor, Windsurf, OpenCode) for this project.
**Project Context:**
- **Platform-Target:** ${targetPlatform}
- **Tech Stack:** ${techStack}




### Design System Summary (MUST FOLLOW)
- **Color Palette:** (Background, Surface, Primary Accent, Secondary Accent, Success, Warning, Error, Text Primary, Text Secondary, Border) — with exact hex codes.
- **Typography Scale:** (xs, sm, base, lg, xl, 2xl, 3xl) with font families, **platform-native sizes (sp for Android/Kotlin/Compose, rem/px for web)**, weights, line-heights, and usage of each.
- **Platform-aware Units:** if the target app is Mobile / Android / Kotlin / Compose, text sizes must use sp and layout spacing must use dp; otherwise use rem / px for web UI.
- **Interface Layout:** spacing scale, grid/column structure, responsive breakpoints (mobile, tablet, desktop), core UI components (buttons, inputs, cards, navigation, modals), and the overall page shell for the main screens.
- **Compose Component Naming:** for Android / Kotlin / Compose, \`BottomNavigation\` in Material 3 Compose is called \`NavigationBar\` and \`BottomNavigationItem\` is \`NavigationBarItem\`; always use these exact Compose names so a coding agent resolves the correct API.

### Code Quality Rules — Anti-Slop (MUST FOLLOW)
- **No Redundant Comments:** Never add comments like '// This function handles X' or '// Initialize MainActivity'. Code must be self-explanatory.
- **Minimal Boilerplate:** Share one implementation for repeated patterns; never duplicate similar handlers or models.
- **No Tutorial Prose:** Do not write introductory or explanatory paragraphs in code files (no "We need to...", "Also...").
- **Plain & Direct:** Write production-ready code only. Skip metaphor, skip "Think of this as...".
- **No Dead Code:** Every function, class, and constant must be used in the generated application.
- **Kotlin / Compose (when the target platform is Android):** prefer StateFlow / SharedFlow for state and events, keep UI state separate from business state, and use remember / derivedStateOf correctly to avoid recomposition loops.

### Database Schema Summary (FROM Section 5 — MUST ATTACH)
- Take the English ERD / relational schema from the PRD and restate it as an execution table list — NEVER a prose bullet list.
- List EVERY entity from Section 5's ERD by its exact name (including lookup, product, item, and child tables; never omit one) with every column and its type plus PK/FK/UNIQUE flags and relationships. Preserve idempotency keys, per-item discount/tax, audit constraints, and date/timestamp types.
- **Scheduling Columns:** for task / calendar / planning apps, the task entity must include scheduled_date, scheduled_slot_start and scheduled_slot_end so a coding agent can implement rescheduling logic (drag to an empty next-day slot).
- **Time-boxing Columns:** for planning / productivity apps, include work_start_minutes and work_end_minutes in the settings entity (daily active-hour boundaries) so the agent can build daily limits.
- Keep it compact so any coding agent (Cursor, Claude, Windsurf) can recreate the database model from any PRD.

### API Endpoints Summary (FROM Section 6 — MUST ATTACH)
- Take the English RESTful endpoints from the PRD and restate the key ones.
- For every endpoint: Method, Path, Request Body, Response Status, Auth Header requirement plus role authorization, and error codes / conflict-resolution rule for sync endpoints.
- Keep it compact so any coding agent can build the network layer from any PRD.

### Brief-Specific Execution Rules (MUST INCLUDE when the brief specifies money, roles, sync, or tests)
- **No Floating-Point Money:** fixed-precision decimal or scaled integers only; never f32/f64 for currency.
- **Role/Permission Matrix:** every role with its allowed and forbidden actions.
- **Audit & Data Integrity Constraints:** append-only audit logs (never DELETE/UPDATE), idempotency uniqueness.
- **Required Test Suites:** the unit, FFI/integration, and hardware/device test suites named in the brief.

TOKEN OPTIMIZATION:
${isCompress ? '- Use concise, informative sentence formulations; skip any filler.' : ''}
${isConcise ? '- Use concise, representative code notation.' : ''}
${isMinimalist ? '- Prioritize the YAGNI principle (You Aren\'t Gonna Need It) and a lean modular architecture.' : ''}

FINAL OUTPUT CHECK (APPLIES RIGHT BEFORE YOU WRITE):
- Your ONLY valid output starts with "# [App Name] - Project Requirements Document (PRD)" and contains "## 1." through "## 8." in order.
- The user's brief may itself be a numbered checklist, specification, engineering guide, or deliverables list (including words like "Panduan" / "Guide"). That is INPUT, never the required output format: do not mirror its numbering or answer with an AGENTS.md-style guide or rules document. Emit the complete 8-section PRD.
- Section 8 MUST include the H3 blocks "### Design System Summary", "### Database Schema Summary", "### Code Quality Rules - Anti-Slop", and "### Execution Notes for Agents"; never replace them with a short numbered rules list.
- "### Design System Summary" must give exact hex codes, the full type scale with font family / weight / line-height / usage, core components (buttons, inputs, cards, navigation, modals) and the page shell. "### Code Quality Rules - Anti-Slop" must include all six rules, including No Dead Code and Kotlin/Compose state guidance.
- "### Database Schema Summary" must list EVERY entity in Section 5's ERD by exact name (never omit one) with every column and PK/FK/UNIQUE flag, never reduce it to a prose bullet list; keep unrelated state notes under Code Quality.
- When the brief specifies money, roles, offline sync, or tests, Section 8 MUST include "### Brief-Specific Execution Rules" and restate: no floating-point types for money (fixed-precision decimal), the role/permission matrix, append-only audit constraints, sync endpoint error codes, and the required test suites.
`;
    };

    // AI API Call Handler
    const callAIEndpoint = async (userPrompt) => {
        const provider = aiProvider ? aiProvider.value : 'gemini-3.8-flash';
        const customUrl = localStorage.getItem(NINEROUTER_URL_STORAGE);
        const customKey = localStorage.getItem(NINEROUTER_KEY_STORAGE);
        const geminiKey = localStorage.getItem(API_KEY_STORAGE);

        // A model response that never reaches the last numbered sections (7, 8) or ends on
        // an unfinished table row is incomplete — the generation was cut off mid-response
        // (e.g. the RustGet PRD stopped at Section 6). Detect it so the app can retry.
        const getPrdSectionNumbers = (content) =>
            ((content || '').match(/(?:\n|^)[ \t]*##[ \t]+(\d+)\b/gm) || [])
                .map(h => parseInt(h.match(/(\d+)/)[1], 10));
        const isCompletePrdStructure = (content) => {
            const nums = getPrdSectionNumbers(content);
            return [1, 2, 3, 4, 5, 6, 7, 8].every(n => nums.includes(n));
        };
        const isSection8BlocksComplete = (content, userPrompt = '') => {
            const text = content || '';
            const idx = text.search(/(?:^|\n)[ \t]*##[ \t]+8\b/);
            const sec8 = idx >= 0 ? text.slice(idx) : '';
            const designIdx = sec8.search(/^#{3,4}[ \t].*Design System Summary/im);
            const schemaIdx = sec8.search(/^#{3,4}[ \t].*Database Schema Summary/im);
            if (designIdx < 0 || schemaIdx < 0) return false;
            const sectionOf = (at) => {
                const lineEnd = sec8.indexOf('\n', at);
                const rest = lineEnd < 0 ? '' : sec8.slice(lineEnd + 1);
                const next = rest.search(/^#{2,4}[ \t]/m);
                return sec8.slice(at, next >= 0 ? lineEnd + 1 + next : undefined);
            };
            const designSec = sectionOf(designIdx);
            const schemaSec = sectionOf(schemaIdx);
            if (!/#[0-9a-f]{6}\b/i.test(designSec)) return false;
            if (/\bandroid\b|\bkotlin\b|\bcompose\b/i.test(text)
                && (!/\bsp\b/i.test(designSec) || !/\bdp\b/i.test(designSec))) return false;
            const componentHits = ['button', 'input', 'card', 'modal', 'page shell']
                .filter(k => new RegExp('\\b' + k, 'i').test(designSec)).length;
            if (componentHits < 2) return false;
            const posBrief = /\bpos\b|point.of.sale|\bcashier\b|\bkasir\b|thermal.printer|\breceipt\b|\bstruk\b/i.test(userPrompt);
            const apiIdx = sec8.search(/^#{3,4}[ \t].*API Endpoints Summary/im);
            const apiSec = apiIdx >= 0 ? sectionOf(apiIdx) : '';
            const briefRulesOk = !posBrief || (
                /\bcashier\b/i.test(sec8) && /\bsupervisor\b/i.test(sec8) && /\bowner\b/i.test(sec8)
                && /append-only|never\s+(DELETE|UPDATE)/i.test(sec8)
                && /floating[- ]point|f32|f64|fixed-precision|rust_decimal/i.test(sec8)
                && /test\s+suite|unit test|integration test/i.test(sec8)
                && (!/register_id/i.test(schemaSec) || /\bREGISTERS\b/i.test(schemaSec))
                && apiIdx >= 0 && /\brole\b|cashier|supervisor|owner/i.test(apiSec)
            );
            const s5start = text.search(/(?:^|\n)[ \t]*##[ \t]+5\b/);
            const s5end = text.search(/(?:^|\n)[ \t]*##[ \t]+6\b/);
            const sec5 = s5start >= 0 ? text.slice(s5start, s5end > s5start ? s5end : undefined) : '';
            const erdIdx = sec5.search(/^[ \t]*erDiagram\b/im);
            if (erdIdx < 0) return briefRulesOk;
            const rest = sec5.slice(erdIdx);
            const fenceEnd = rest.search(/\n[ \t]*```/);
            const erd = fenceEnd >= 0 ? rest.slice(0, fenceEnd) : rest.split(/\n[ \t]*## /)[0];
            const entities = new Set();
            for (const l of erd.split('\n')) {
                const body = l.match(/^[ \t]*([A-Za-z_]\w*)[ \t]*\{[ \t]*$/);
                if (body) entities.add(body[1].toUpperCase());
                const rel = l.match(/^[ \t]*([A-Za-z_]\w*)[ \t]+(\S*[|{}]\S*)[ \t]+([A-Za-z_]\w*)/);
                if (rel) { entities.add(rel[1].toUpperCase()); entities.add(rel[3].toUpperCase()); }
            }
            if (!entities.size) return briefRulesOk;
            return briefRulesOk && [...entities].every(e => new RegExp('\\b' + e + '\\b', 'i').test(schemaSec));
        };
        const isTruncatedPRD = (content) => {
            if (!content) return false;
            // A complete PRD must carry every numbered section 1-8. A guide that numbers its
            // own rules (## 1..## 6) is incomplete too, and must never pass as a valid PRD.
            if (!isCompletePrdStructure(content)) return true;
            const lines = content.split('\n');
            const lastLine = (lines.slice().reverse().find(l => l.trim()) || '').trim();
            if (lastLine.endsWith('|')) return true;
            // A response cut off right after a heading (e.g. "### Code" with no body) or after
            // an unclosed code fence is incomplete even when sections 1-8 all appear.
            if (/^#{1,6}[ \t]/.test(lastLine)) return true;
            return ((content.match(/^[ \t]*```/gm) || []).length % 2) === 1;
        };
        const MAX_ATTEMPTS = 3; // truncated content is retried twice more
        let truncatedAttempts = 0;
        let guideOnlyAttempts = 0;
        let lastGuideFirstLine = '';
        const withRetryOnTruncation = (content, attempt) => {
            // An AGENTS.md-style guide may number its own rules (## 1..## 6), so detect it by
            // its H1 as well as by a missing "## 1."; a bare retry re-sends the identical
            // request, so spend the budget on the corrective nudge instead.
            const firstLine = (content || '').trim().split('\n')[0];
            const looksLikeGuide = !!(content || '').trim()
                && !/^ERROR|I cannot|I can't|unable to/i.test(content)
                && (!/(?:\n|^)[ \t]*##[ \t]+1\b/.test(content)
                    || /^#\s*AGENTS\.md\b|Architecture & Coding Agent Guide|Development Rules for AI Agents/i.test(firstLine));
            // Single budget gate: offer a retry only while attempts remain. The per-type
            // counters below just build the progress message and drive the guide-nudge state.
            if (attempt >= MAX_ATTEMPTS) return { retry: false, content: content || '' };
            if (looksLikeGuide) {
                guideOnlyAttempts += 1;
                const shortLine = firstLine.slice(0, 120);
                lastGuideFirstLine = normalizeMojibake(shortLine);
                const safeLine = shortLine.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                console.warn(`[LearnDev] guide-only attempt ${attempt + 1}/${MAX_ATTEMPTS}: "${shortLine}"`);
                if (generationProgress) {
                    generationProgress.innerHTML = `<span class="text-xs text-amber-400">Panduan terdeteksi, mengoreksi (percobaan ${guideOnlyAttempts}/${MAX_ATTEMPTS}) - "${safeLine}"</span>`;
                }
                const delay = Math.min(1500 * guideOnlyAttempts, 5000);
                const e = new Error(`Panduan terdeteksi, mengoreksi (percobaan ${guideOnlyAttempts}/${MAX_ATTEMPTS})`);
                return { retry: true, content: e, delay };
            }
            if (isTruncatedPRD(content) || !isSection8BlocksComplete(content, userPrompt)) {
                truncatedAttempts += 1;
                const delay = Math.min(3000 * truncatedAttempts * 2, 30000);
                const e = new Error(`Terpotong ... (percobaan ${truncatedAttempts}/${MAX_ATTEMPTS})`);
                return { retry: true, content: e, delay };
            }
            return { retry: false, content: content || '' };
        };

        // Guide-only correction: prepended to the FRONT of the next request (system prompt on
        // 9Router, instruction block on Gemini), not appended after a long brief where it is easy
        // to overlook.
        const GUIDE_ONLY_HINT = 'CRITICAL CORRECTION: Your previous response was an AGENTS.md-style engineering guide, not a PRD, and was REJECTED. Before writing anything else, output ONLY the full 8-section PRD: first line "# [App Name] - Project Requirements Document (PRD)", then "## 1. Executive Summary & Problem Statement" through "## 8.". Even if the user brief is a numbered checklist or says "Panduan"/"Guide", that is input only - never mirror it as a guide document.\n\n';
        // Last-resort retry: drop the long system prompt entirely so a model stuck in
        // "engineering rules" mode has only the section skeleton and the user's brief.
        const GUIDE_SKELETON_HINT = 'OUTPUT ONLY A FULL 8-SECTION PRD. First line: "# [App Name] - Project Requirements Document (PRD)". Then write real content under each numbered H2 heading in order:\n'
            + '## 1. Executive Summary & Problem Statement\n## 2. Technical Architecture & Tech Stack\n## 3. Product Design Specification\n'
            + '## 4. System Workflow & Mermaid Diagrams\n## 5. Database Schema (ERD)\n## 6. API Endpoints Specification\n'
            + '## 7. Feature Details & User Stories\n## 8. AGENTS.md File Guide / Cursor Rules\n'
            + 'No commentary before the title. Never output a standalone AGENTS.md, checklist, or rules document.\n\nUSER BRIEF:\n';

        // Strip a model error stub (e.g. "ERROR: Cannot read clipboard ...") that sometimes
        // precedes the actual PRD document. Returns the document from the first heading;
        // throws a friendly error if the content is still unusable.
        const sanitizePRD = (text) => {
            let content = (text || '').trim();
            const heading = content.indexOf('\n# ');
            if (heading > 0) content = content.slice(heading + 1).trim();
            if (!content || /^ERROR|I cannot|I can't|unable to/i.test(content)) {
                throw new Error('The model did not return a valid PRD. Please try again.');
            }
            // A complete PRD carries every numbered section 1-8. An AGENTS.md-style guide
            // that numbers its own rules (e.g. ## 1..## 6) is not a PRD; reject it instead
            // of displaying a wrong-format document as success.
            if (!isCompletePrdStructure(content)
                || /^#\s*AGENTS\.md\b|Architecture & Coding Agent Guide|Development Rules for AI Agents/i.test(content.split('\n')[0])) {
                throw new Error(`Model menghasilkan dokumen panduan engineering (gaya AGENTS.md), bukan PRD lengkap Section 1-8, setelah percobaan otomatis habis. Baris pertama model: "${lastGuideFirstLine || content.split('\n')[0].slice(0, 100)}". Tekan Generate PRD lagi, atau ubah prompt agar meminta PRD untuk aplikasi.`);
            }
            return content;
        };

        // Option 1: 9Router / OpenAI-compatible endpoint
        if (customUrl) {
            const endpoint = customUrl.replace(/\/+$/, '') + '/chat/completions';
            const headers = { 'Content-Type': 'application/json' };
            if (customKey) headers['Authorization'] = `Bearer ${customKey}`;

            const fetchWithRetry = async (attempt = 1) => {
                const useSkeleton = guideOnlyAttempts >= MAX_ATTEMPTS - 1;
                if (useSkeleton && generationProgress) {
                    generationProgress.innerHTML = '<span class="text-xs text-amber-400">Percobaan terakhir: menyusun ulang permintaan ringkas...</span>';
                }
                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        model: provider,
                        messages: [
                            { role: 'system', content: useSkeleton ? GUIDE_SKELETON_HINT : (guideOnlyAttempts > 0 ? GUIDE_ONLY_HINT + buildSystemPrompt(userPrompt) : buildSystemPrompt(userPrompt)) },
                            { role: 'user', content: userPrompt }
                        ],
                        temperature: 0.3
                    })
                });

                if (!res.ok) {
                    const errText = await res.text().catch(() => '');
                    const msg = res.statusText || errText || `server error (${res.status})`;
                    // Retry on server overload (503) / overload (429) / any 5xx up to 4 attempts with backoff
                    if ((res.status >= 500 || res.status === 429) && attempt < 4) {
                        const delay = Math.min(2000 * attempt * 2, 30000);
                        await new Promise(r => setTimeout(r, delay));
                        return fetchWithRetry(attempt + 1);
                    }
                    throw new Error(`9Router error (${res.status}): ${msg}`);
                }
                const data = await res.json().catch(() => ({}));
                const content = data.choices?.[0]?.message?.content || '';
                const res9 = withRetryOnTruncation(content, attempt);
                if (res9.retry) {
                    await new Promise(r => setTimeout(r, res9.delay));
                    return fetchWithRetry(attempt + 1);
                }
                try {
                    return sanitizePRD(res9.content);
                } catch (e) {
                    // Guide-only failures share the guide counter from withRetryOnTruncation so
                    // the truncation budget cannot starve the corrective nudge; other failures
                    // (e.g. a model error stub) still use the plain attempt budget.
                    const guideOnly = e.message.includes('dokumen panduan engineering');
                    if (guideOnly) guideOnlyAttempts += 1;
                    if ((guideOnly ? guideOnlyAttempts : attempt) < MAX_ATTEMPTS) {
                        await new Promise(r => setTimeout(r, Math.min(2000 * attempt, 10000)));
                        return fetchWithRetry(attempt + 1);
                    }
                    throw e;
                }
            };

            return await fetchWithRetry();
        }

        // Option 2: Direct Google Gemini API
        if (!geminiKey) {
            throw new Error('API Key belum diatur. Klik tombol API Key di navbar atas untuk memasukkan Gemini API Key.');
        }

        const primaryModel = provider.includes('3.8') ? 'gemini-3.8-flash' : (provider.includes('pro') ? 'gemini-2.5-pro' : 'gemini-2.5-flash');
        let fallbackUsed = false;
        const buildGeminiUrl = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;

        const payload = {
            contents: [
                {
                    role: 'user',
                    parts: [
                        { text: `${buildSystemPrompt(userPrompt)}\n\nUSER IDEA:\n${userPrompt}` }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS
            }
        };

        const fetchWithRetry = async (attempt = 1, model = primaryModel) => {
            let res;
            const reqUrl = buildGeminiUrl(model);
            // On the last guide-only retry, drop the long rules prompt for a short skeleton;
            // earlier retries put the corrective nudge at the FRONT of the instruction text.
            const useSkeleton = guideOnlyAttempts >= MAX_ATTEMPTS - 1;
            if (useSkeleton && generationProgress) {
                generationProgress.innerHTML = '<span class="text-xs text-amber-400">Percobaan terakhir: menyusun ulang permintaan ringkas...</span>';
            }
            const reqPayload = useSkeleton
                ? { ...payload, contents: [{ role: 'user', parts: [{ text: `${GUIDE_SKELETON_HINT}${userPrompt}` }] }], generationConfig: { temperature: 0.2, maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS } }
                : guideOnlyAttempts > 0
                    ? { ...payload, contents: [{ role: 'user', parts: [{ text: `${GUIDE_ONLY_HINT}${buildSystemPrompt(userPrompt)}\n\nUSER IDEA:\n${userPrompt}` }] }] }
                    : payload;
            try {
                res = await fetch(reqUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(reqPayload)
                });
            } catch (networkError) {
                if (attempt < 3) {
                    await new Promise(r => setTimeout(r, 1500 * attempt));
                    return fetchWithRetry(attempt + 1);
                }
                throw new Error(`Network error: ${networkError.message}`);
            }

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                const msg = err.error?.message || `Google API error status ${res.status}`;
                // Retry on server overload (503), rate limit (429) or any 5xx up to 4 attempts with backoff
                if (attempt < 4 && (res.status >= 500 || res.status === 429)) {
                    const delay = Math.min(2000 * attempt * 2, 30000);
                    await new Promise(r => setTimeout(r, delay));
                    return fetchWithRetry(attempt + 1);
                }
                // Overload fallback: one retry on Gemini 2.5 Flash when the primary model is
                // too busy (503/529), so a Google-side spike does not kill the whole request.
                if (!fallbackUsed && (res.status === 503 || res.status === 529) && model !== 'gemini-2.5-flash') {
                    fallbackUsed = true;
                    if (generationProgress) {
                        generationProgress.innerHTML = `<span class="text-xs text-amber-400"><i class="fa-solid fa-bolt mr-1"></i> ${model} sedang overload - beralih ke Gemini 2.5 Flash...</span>`;
                    }
                    return fetchWithRetry(1, 'gemini-2.5-flash');
                }
                throw new Error(msg);
            }

            const json = await res.json();
            let text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const gem = withRetryOnTruncation(text, attempt);
            if (gem.retry) {
                await new Promise(r => setTimeout(r, gem.delay));
                return fetchWithRetry(attempt + 1, model);
            }
            try {
                return sanitizePRD(gem.content);
            } catch (e) {
                // Guide-only failures share the guide counter from withRetryOnTruncation so
                // the truncation budget cannot starve the corrective nudge; other failures
                // (e.g. a model error stub) still use the plain attempt budget.
                const guideOnly = e.message.includes('dokumen panduan engineering');
                if (guideOnly) guideOnlyAttempts += 1;
                if ((guideOnly ? guideOnlyAttempts : attempt) < MAX_ATTEMPTS) {
                    await new Promise(r => setTimeout(r, Math.min(2000 * attempt, 10000)));
                    return fetchWithRetry(attempt + 1, model);
                }
                throw e;
            }
        };

        const result = await fetchWithRetry();
        return result;
    };

    // Helper: Clean & Sanitize Mermaid Syntax
    const cleanMermaidCode = (raw) => {
        let text = (raw || '').trim();
        text = text.replace(/^```mermaid\s*/i, '').replace(/```$/i, '').trim();

        const lines = text.split('\n');
        const cleanedLines = [];
        let inErdEntity = false;
        const definedNodeIds = new Set();
        const referencedNodeIds = new Set();
        const outputtedNodeIds = new Set();

        // Pass 1: collect all defined node IDs and referenced node IDs
        for (let rawLine of lines) {
            const tl = rawLine.trim();
            if (!tl) continue;

            // Node definitions: `ID[...]` `ID(...)` `ID{...}` `ID>...]` (anywhere in line, including edge lines)
            const nodeDefs = tl.matchAll(/(\w+)\s*[\[\(\{<]/g);
            for (const nd of nodeDefs) {
                definedNodeIds.add(nd[1]);
            }

            // Edge references: `A --> B` or `A -->|label| B` or `A --- B`
            const edgeRefs = tl.match(/\b([A-Za-z_][A-Za-z0-9_]*)\s*(-->|---)\s*/g);
            if (edgeRefs) {
                for (const ref of edgeRefs) {
                    const m = ref.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
                    if (m) referencedNodeIds.add(m[1]);
                }
            }

            // Edge targets: `--> B` or `-->|label| B` or `---> B`
            const edgeTargets = tl.match(/(-->|---)\s*\|?[^|]*\|?\s*([A-Za-z_][A-Za-z0-9_]*)/g);
            if (edgeTargets) {
                for (const t of edgeTargets) {
                    const m = t.match(/([A-Za-z_][A-Za-z0-9_]*)\s*$/);
                    if (m) referencedNodeIds.add(m[1]);
                }
            }
        }

        // Pass 2: sanitize lines, skip duplicate node defs, remove edges to undefined nodes
        for (let line of lines) {
            let l = line.trim();
            if (!l) continue;

            // Track erDiagram entity blocks
            if (/erDiagram/i.test(l)) inErdEntity = false;
            if (/^\w+\s*\{/.test(l)) { inErdEntity = true; cleanedLines.push('    ' + l); continue; }
            if (/^\}/.test(l)) { inErdEntity = false; cleanedLines.push('    ' + l); continue; }

            // Namespace: `namespace replika {` / `namespace replika` — biarkan utuh (Mermaid support)
            if (/^namespace\b/i.test(l)) {
                cleanedLines.push('    ' + l);
                continue;
            }

            // Inside erDiagram entity block: keep only `type name`
            // Normalisasi tipe SQL berukuran: varchar(255) → varchar, decimal(5,2) → decimal
            // (tanda kurung ditolak parser Mermaid ERD)
            if (inErdEntity) {
                l = l.replace(/([A-Za-z_][\w]*)\s*\([^)]*\)/g, '$1');
                l = l.replace(/"[^"]*"/g, '');
                l = l.replace(/^\s*(\w+)\s+(\w+)\b.*$/, '$1 $2');
                cleanedLines.push('        ' + l);
                continue;
            }

            // Normalisasi judul subgraph: `subgraph X (PWA Client)` -> `subgraph X ["PWA Client"]
            // (kurang/karakter khusus tanpa kutip mematahkan parser Mermaid)
            if (/^subgraph\b/i.test(l)) {
                const sm = l.match(/^subgraph\s+(\w+)(.*)$/i);
                if (sm) {
                    let title = (sm[2] || '').trim().replace(/^[\["]|[\]"]$/g, '').replace(/"/g, '').trim();
                    if (title && !title.toLowerCase().includes(sm[1].toLowerCase())) {
                        title = `${sm[1]} ${title}`;
                    }
                    l = title ? `subgraph ${sm[1]} ["${title}"]` : `subgraph ${sm[1]}`;
                }
                cleanedLines.push('    ' + l);
                continue;
            }

            // Skip duplicate node definitions (keep first occurrence)
            const nodeDef = l.match(/^(\w+)\s*[\[\(\{<]/);
            if (nodeDef && !l.includes('-->') && !l.includes('---')) {
                const id = nodeDef[1];
                if (outputtedNodeIds.has(id)) {
                    continue;
                }
                outputtedNodeIds.add(id);
            }

            // Remove edges that reference undefined nodes (source or target not defined)
            const isEdge = l.includes('-->') || l.includes('---');
            if (isEdge) {
                const sourceMatch = l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(-->|---)/);
                const targetMatch = l.match(/(-->|---)\s*\|?[^|]*\|?\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/);
                const src = sourceMatch ? sourceMatch[1] : null;
                const tgt = targetMatch ? targetMatch[targetMatch.length - 1] : null;
                if ((src && !definedNodeIds.has(src)) || (tgt && !definedNodeIds.has(tgt))) {
                    continue;
                }

                // Strip bracketed text from already-output node refs (avoid duplicate definitions; keep first occurrence with brackets)
                l = l.replace(/\b(\w+)\[[^\]]*\]/g, (match, id) => {
                    if (outputtedNodeIds.has(id)) return id;
                    outputtedNodeIds.add(id);
                    return match;
                });
            }

            // Fix arrow labels: Convert `A -- label --> B` to `A -->|"label"| B` (flowchart)
            l = l.replace(/\s+--\s+([^\n>]+?)\s+-->\s+/g, (match, label) => {
                const cleanLabel = label.replace(/"/g, '').trim();
                return ` -->|"${cleanLabel}"| `;
            });

            // Fix erDiagram relationship labels: `ENTITY ||--o{ ENTITY : label` -> `... : "label"`
            l = l.replace(/(\s*:\s*)([^"\n]+?)\s*$/g, (match, colon, label) => {
                const cleanLabel = label.replace(/"/g, '').trim();
                return `${colon}"${cleanLabel}"`;
            });

            // Fix bracket node text without quotes: e.g. A[Label Text / Info?] -> A["Label Text / Info?"]
            l = l.replace(/(\b[a-zA-Z0-9_]+)\[([^"\]\n]+?)\]/g, (match, id, content) => {
                if (outputtedNodeIds.has(id)) return match;
                return `${id}["${content.trim()}"]`;
            });

            // Fix curly bracket (decision) text without quotes: e.g. B{Status OK?} -> B{"Status OK?"}
            l = l.replace(/(\b[a-zA-Z0-9_]+)\{([^"\}\n]+?)\}/g, (match, id, content) => {
                return `${id}{"${content.trim()}"}`;
            });

            cleanedLines.push('    ' + l);
        }

        if (!cleanedLines.some(line => /^(flowchart|graph|sequenceDiagram|classDiagram|erDiagram)/i.test(line.trim()))) {
            cleanedLines.unshift('flowchart TD');
        } else {
            const firstIdx = cleanedLines.findIndex(line => /^(flowchart|graph|sequenceDiagram|classDiagram|erDiagram)/i.test(line.trim()));
            if (firstIdx !== -1) {
                cleanedLines[firstIdx] = cleanedLines[firstIdx].trim();
            }
        }

        return cleanedLines.join('\n');
    };

    // Render Pipeline
    const renderMarkdownPRD = async (rawMarkdown) => {
        // Clean markdown: strip conversational greetings / preambles before the first heading
        let cleanMarkdown = (rawMarkdown || '').trim();
        const firstHeadingIndex = cleanMarkdown.search(/^#\s+/m);
        if (firstHeadingIndex > 0) {
            cleanMarkdown = cleanMarkdown.slice(firstHeadingIndex).trim();
        }
        generatedMarkdown = cleanMarkdown;
        if (!prdPreview) return;

        // Marked configuration
        marked.setOptions({
            gfm: true,
            breaks: true,
            headerIds: true
        });

        prdPreview.innerHTML = marked.parse(cleanMarkdown);
        prdPreview.classList.remove('hidden');

        // Prism syntax highlighting
        if (window.Prism) {
            Prism.highlightAllUnder(prdPreview);
        }

        // Mermaid Rendering
        if (window.mermaid) {
            const mermaidBlocks = Array.from(prdPreview.querySelectorAll('pre code.language-mermaid'));
            for (let i = 0; i < mermaidBlocks.length; i++) {
                const block = mermaidBlocks[i];
                const pre = block.parentElement;
                let code = cleanMermaidCode(block.textContent);

                const container = document.createElement('div');
                container.className = 'mermaid-wrapper my-6 p-4 bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto flex justify-center';
                const mermaidId = `mermaid-diag-${Date.now()}-${i}`;

                // Mermaid render with progressive fallback
                const renderWithRetry = async (codeToRender) => {
                    const isErd = /^erDiagram\b/im.test(codeToRender);
                    let attempts;
                    if (isErd) {
                        // ERD: 1) kode utuh → 2) badan entitas dikosongkan (atribut rusak
                        // diabaikan, entitas tetap tergambar) → 3) relasi saja (dijamin valid)
                        const relsOnly = ['erDiagram'];
                        for (const l of codeToRender.split('\n')) {
                            const m = l.match(/^\s*([A-Za-z_]\w*)\s+(\S*[|{}]\S*)\s+([A-Za-z_]\w*)/);
                            if (m) {
                                const lbl = (l.match(/"([^"]*)"/) || [])[1] || 'rel';
                                relsOnly.push(`${m[1]} ${m[2]} ${m[3]} : "${lbl}"`);
                            }
                        }
                        attempts = [
                            codeToRender,
                            // Line-anchored: only empty entity bodies, never the "o{" in "||--o{".
                            codeToRender.replace(/^[ \t]*(\w+)[ \t]*\{[\s\S]*?^[ \t]*\}/gm, '$1 {}'),
                            relsOnly.join('\n'),
                        ];
                    } else {
                        attempts = [
                            codeToRender, // Attempt 1: full sanitized code
                            codeToRender.replace(/\|"[^"]*"\|/g, ' --> '), // Attempt 2: no edge labels
                            codeToRender.replace(/\|"[^"]*"\|/g, ' --> ').replace(/\[[^\]]*\]/g, ''), // Attempt 3: no brackets, no edge labels (simplest valid Mermaid)
                        ];
                    }

                    let lastError = null;
                    for (let a = 0; a < attempts.length; a++) {
                        const id = `${mermaidId}-a${a}`;
                        try {
                            const leftover = document.getElementById('d' + id) || document.getElementById(id);
                            if (leftover) leftover.remove();
                            const { svg } = await mermaid.render(id, attempts[a]);
                            return svg;
                        } catch (e) {
                            lastError = e;
                            console.warn(`[LearnDev] mermaid attempt ${a + 1}/${attempts.length} failed:`, e?.message || e);
                        }
                    }
                    throw lastError || new Error('All render attempts failed');
                };

                try {
                    const svg = await renderWithRetry(code);
                    if (svg) {
                        container.innerHTML = svg;
                        container.dataset.mermaidCode = code;
                        container.dataset.mermaidId = mermaidId;

                        // Unduh kontrol diagram
                        const downloadControls = document.createElement('div');
                        downloadControls.className = 'flex items-center gap-2 mt-2 px-3 py-2 bg-slate-900/80 border border-slate-800 rounded-lg flex-wrap';
                        downloadControls.innerHTML = `
                            <span class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Unduh Diagram</span>
                            <button class="download-svg p-2 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-md transition" title="Unduh SVG"><i class="fa-solid fa-file-code"></i></button>
                            <button class="download-png p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition" title="Unduh PNG"><i class="fa-solid fa-image"></i></button>
                            <button class="download-jpg p-2 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-md transition" title="Unduh JPG"><i class="fa-solid fa-file-image"></i></button>
                            <button class="download-fullscreen p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition" title="Fullscreen Diagram"><i class="fa-solid fa-expand"></i></button>
                        `;
                        const parent = pre.parentNode;
                        parent.replaceChild(container, pre);
                        parent.insertBefore(downloadControls, container.nextSibling);

                        downloadControls.querySelector('.download-svg').addEventListener('click', () => downloadMermaidSVG(container));
                        downloadControls.querySelector('.download-png').addEventListener('click', () => downloadMermaidImage(container, 'png'));
                        downloadControls.querySelector('.download-jpg').addEventListener('click', () => downloadMermaidImage(container, 'jpg'));
                        downloadControls.querySelector('.download-fullscreen').addEventListener('click', () => openMermaidFullscreen(container));
                    } else {
                        throw new Error('All render attempts failed');
                    }
                } catch (diagErr) {
                    console.error('Mermaid Render Error [' + mermaidId + ']:', diagErr, '\nCode:\n' + code);
                    for (let a = 0; a < 3; a++) {
                        const leftover = document.getElementById('d' + mermaidId + '-a' + a) || document.getElementById(mermaidId + '-a' + a);
                        if (leftover) leftover.remove();
                    }

                    const errMsg = (diagErr?.message || String(diagErr))
                        .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                    container.className = 'mermaid-wrapper my-6 p-4 bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto';
                    container.innerHTML = `
                        <div class="text-xs text-emerald-400 font-mono mb-2 flex items-center gap-1.5">
                            <i class="fa-solid fa-diagram-project"></i> Diagram Mermaid (Syntax Fallback)
                        </div>
                        <div class="text-[10px] text-red-400 font-mono mb-1 px-2 py-1 bg-red-500/10 rounded border border-red-500/20 max-w-fit">${errMsg}</div>
                        <pre class="text-xs text-slate-300 font-mono bg-slate-900/60 p-3 rounded-lg overflow-x-auto border border-slate-800">${code}</pre>
                    `;
                    pre.parentNode.replaceChild(container, pre);
                }
            }
        }
    };

    // Helper: Filename sanitizer
    const getPrdTitle = () => {
        if (!generatedMarkdown) return 'PRD-LearnDev';
        const match = generatedMarkdown.match(/^#\s+(.+)$/m);
        if (match) {
            return match[1].replace(/[\/\\:*?"<>|#]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
        }
        return 'PRD-LearnDev';
    };

    // Helper: Sanitize SVG agar tidak tainted saat dirasterisasi ke canvas
    // Bekerja di level string untuk menangkap SEMUA pola referensi external
    // (@import font Google, url() external, href external, dll) di mana pun posisinya
    const sanitizeSvgForCanvas = (svgEl) => {
        const clone = svgEl.cloneNode(true);

        // 1. Hapus elemen <link> stylesheet external
        clone.querySelectorAll('link').forEach((link) => link.remove());

        // 2. Konversi <foreignObject> (label HTML) menjadi SVG <text> pada posisi
        //    ABSOLUT + word-wrap manual. SVG yang berisi foreignObject SELALU
        //    men-taint canvas (security model browser). Mermaid merender label
        //    panjang sebagai HTML multi-line (break-spaces + max-width), sedangkan
        //    SVG <text> tidak ada wrapping — tanpa pemotongan baris, teks muncrat
        //    kesamping melewati batas node. Posisi absolut = x/y foreignObject +
        //    akumulasi translate() semua elemen <g> induk.
        const svgNs = 'http://www.w3.org/2000/svg';
        const FONT_SIZE = 16;
        const LINE_HEIGHT = FONT_SIZE * 1.5; // line-height: 1.5 (sama dengan Mermaid)
        const CHAR_W = FONT_SIZE * 0.55;     // estimasi lebar char rata-rata + margin
        // Pecah teks menjadi baris-baris yang muat dalam maxWidth (px).
        const wrapText = (text, maxWidth) => {
            const words = text.split(/\s+/).filter(Boolean);
            const lines = [];
            let cur = '';
            for (const word of words) {
                let candidate = cur ? cur + ' ' + word : word;
                if (candidate.length * CHAR_W <= maxWidth) { cur = candidate; continue; }
                if (cur) { lines.push(cur); cur = ''; }
                // kata tunggal lebih panjang dari baris -> hard split per char
                if (word.length * CHAR_W > maxWidth) {
                    const perLine = Math.max(1, Math.floor(maxWidth / CHAR_W));
                    for (let i = 0; i < word.length; i += perLine) lines.push(word.slice(i, i + perLine));
                } else { cur = word; }
            }
            if (cur) lines.push(cur);
            return lines;
        };
        clone.querySelectorAll('foreignObject').forEach((fo) => {
            const num = (name) => {
                const v = fo.getAttribute(name);
                return v ? parseFloat(v) : 0;
            };
            const fx = num('x'), fy = num('y'), fw = num('width');
            let tx = 0, ty = 0;
            let ancestor = fo.parentElement;
            while (ancestor && ancestor !== clone) {
                const t = ancestor.getAttribute && ancestor.getAttribute('transform');
                if (t) {
                    const m = t.match(/translate\s*\(\s*([-\d.eE]+)[\s,]+([-\d.eE]+)/);
                    if (m) { tx += parseFloat(m[1]); ty += parseFloat(m[2]); }
                }
                ancestor = ancestor.parentElement;
            }
            // textContent: browser decode entity, XMLSerializer encode ulang -> aman
            const text = (fo.textContent || '').replace(/\s+/g, ' ').trim();
            if (!text) { fo.remove(); return; }
            const cx = tx + fx + fw / 2;
            const cy = ty + fy + num('height') / 2;
            // max-width aktual label (dari inline style), fallback ke width foreignObject
            let maxW = fw;
            const div = fo.querySelector('div');
            if (div) {
                const mw = div.getAttribute && div.getAttribute('style');
                const mm = mw && mw.match(/max-width:\s*(\d+(?:\.\d+)?)px/);
                if (mm) maxW = parseFloat(mm[1]);
            }
            const textEl = document.createElementNS(svgNs, 'text');
            textEl.setAttribute('text-anchor', 'middle');
            textEl.setAttribute('fill', '#f8fafc');
            textEl.setAttribute('font-size', String(FONT_SIZE));
            textEl.setAttribute('font-family', 'Segoe UI, system-ui, sans-serif');
            const lines = (text.length * CHAR_W > maxW) ? wrapText(text, maxW) : [text];
            if (lines.length === 1) {
                textEl.setAttribute('x', String(cx));
                textEl.setAttribute('y', String(cy));
                textEl.setAttribute('dominant-baseline', 'central');
                textEl.textContent = lines[0];
            } else {
                // Pusatkan blok baris secara vertikal di cy. Baseline baris
                // pertama = cy - offset (n-1)/2 baris + setengah ascent.
                const y0 = cy - (lines.length - 1) * LINE_HEIGHT / 2 + FONT_SIZE * 0.35;
                lines.forEach((line, i) => {
                    const ts = document.createElementNS(svgNs, 'tspan');
                    ts.setAttribute('x', String(cx));
                    if (i === 0) ts.setAttribute('y', String(y0));
                    else ts.setAttribute('dy', String(LINE_HEIGHT));
                    ts.textContent = line;
                    textEl.appendChild(ts);
                });
            }
            clone.appendChild(textEl);
            fo.remove();
        });

        // 3. Serialisasi ke string untuk pembersihan ekstensif
        let svgString = new XMLSerializer().serializeToString(clone);

        // 3. Strip @import dalam semua bentuk:
        //    @import url("https://...");  @import "https://...";  @import url(https://...);
        svgString = svgString.replace(/@import\s+(?:url\(\s*)?['"]?(?:https?:)?\/\/[^;'")\n]*['"]?\s*\)?\s*;?/gi, '');

        // 4. Ganti url() external dengan 'none' — termasuk yang dibungkus entitas HTML (&quot; / &#39;)
        svgString = svgString.replace(/url\(\s*(?:['"]|&quot;|&#39;|&apos;)*(?:https?:)?\/\/[^'")\n]*(?:['"]|&quot;|&#39;|&apos;)*\s*\)/gi, 'none');

        // 5. Hapus atribut href/xlink:href external (tag <image>, <use>, <link> residual)
        svgString = svgString.replace(/\s(?:xlink:)?href\s*=\s*["'](?:https?:)?\/\/[^"']*["']/gi, '');

        // 6. Hapus @font-face block yang mereferensikan external
        svgString = svgString.replace(/@font-face\s*\{[^}]*(?:https?:)?\/\/[^}]*\}/gi, '');

        // 7. Pastikan namespace SVG lengkap
        if (!/xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/.test(svgString)) {
            svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
        }

        return svgString;
    };

    // Unduh Diagram Mermaid sebagai SVG
    const downloadMermaidSVG = (container) => {
        const svgEl = container.querySelector('svg');
        if (!svgEl) return;
        // Bersihkan referensi external agar file SVG self-contained & aman
        const svgData = sanitizeSvgForCanvas(svgEl);
        const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const diagramId = container.dataset.mermaidId || 'diagram';
        a.download = `${getPrdTitle()}-${diagramId}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('success', 'Diagram SVG berhasil diunduh');
    };

    // Unduh Diagram Mermaid sebagai PNG / JPG
    const downloadMermaidImage = async (container, format) => {
        const svgEl = container.querySelector('svg');
        if (!svgEl) return;

        try {
            const bbox = svgEl.getBoundingClientRect();
            const viewBox = svgEl.viewBox?.baseVal;
            const width = (viewBox && viewBox.width > 0) ? viewBox.width : (bbox.width > 0 ? bbox.width : 1000);
            const height = (viewBox && viewBox.height > 0) ? viewBox.height : (bbox.height > 0 ? bbox.height : 700);

            // Sanitasi SVG: hilangkan SEMUA referensi external (font @import, url(), dll)
            // agar canvas tidak tainted dan toBlob tidak throw SecurityError.
            // sanitizeSvgForCanvas mengembalikan string SVG yang sudah bersih.
            let svgData = sanitizeSvgForCanvas(svgEl);

            // Set ukuran eksplisit pada elemen <svg> terluar
            svgData = svgData.replace(
                /^<svg\b([^>]*)>/,
                (m, attrs) => {
                    let cleaned = attrs
                        .replace(/\swidth=["'][^"']*["']/gi, '')
                        .replace(/\sheight=["'][^"']*["']/gi, '');
                    return `<svg${cleaned} width="${width}" height="${height}">`;
                }
            );

            const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();

            img.onload = () => {
                try {
                    const scale = 3; // retina scale — lebih tinggi = teks PNG lebih tajam
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.round(width * scale);
                    canvas.height = Math.round(height * scale);
                    const ctx = canvas.getContext('2d');
                    if (!ctx) { URL.revokeObjectURL(url); return; }

                    ctx.fillStyle = '#0b0f17';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    URL.revokeObjectURL(url);

                    const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
                    const ext = format === 'jpg' ? 'jpg' : 'png';
                    canvas.toBlob((blob) => {
                        if (!blob) { console.error(`Mermaid export: canvas.toBlob mengembalikan null (format=${format}) — fallback ke SVG.`); downloadMermaidSVG(container); return; }
                        const downloadUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = downloadUrl;
                        const diagramId = container.dataset.mermaidId || 'diagram';
                        a.download = `${getPrdTitle()}-${diagramId}.${ext}`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(downloadUrl);
                        showToast('success', `Diagram ${ext.toUpperCase()} berhasil diunduh`);
                    }, mimeType, format === 'jpg' ? 0.95 : undefined);
                } catch (canvasErr) {
                    // Fallback: unduh sebagai SVG bila canvas tetap tainted
                    console.error('Canvas export error:', canvasErr);
                    URL.revokeObjectURL(url);
                    downloadMermaidSVG(container);
                }
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                console.error(`Mermaid export: SVG blob gagal dimuat sebagai image (format=${format}). Kemungkinan SVG malformed (label mengandung karakter & < > mentah) — fallback ke SVG.`);
                downloadMermaidSVG(container);
            };
            img.src = url;
        } catch (e) {
            console.error('Mermaid export error:', e);
            downloadMermaidSVG(container);
        }
    };

    // Fullscreen Mermaid Diagram dengan Kontrol Zoom & Pan
    const openMermaidFullscreen = (container) => {
        const svgEl = container.querySelector('svg');
        if (!svgEl) return;

        let zoomScale = 1;

        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-50 bg-[#0b0f17] flex flex-col items-center justify-between p-4 overflow-hidden';

        const headerBar = document.createElement('div');
        headerBar.className = 'w-full flex items-center justify-between z-10 bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl max-w-4xl shadow-2xl';
        headerBar.innerHTML = `
            <div class="flex items-center gap-2 text-slate-200 font-semibold text-xs tracking-wider">
                <i class="fa-solid fa-diagram-project text-emerald-400"></i>
                <span>Fullscreen Diagram</span>
            </div>
            <div class="flex items-center gap-1.5">
                <button id="fsZoomOut" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Perkecil (-)"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
                <button id="fsReset" class="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition text-xs font-mono font-semibold" title="Reset Ukuran (100%)">100%</button>
                <button id="fsZoomIn" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Perbesar (+)"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
                <div class="w-px h-5 bg-slate-800 mx-1"></div>
                <button id="fsClose" class="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition shadow-md" title="Tutup (Esc)"><i class="fa-solid fa-xmark text-sm"></i></button>
            </div>
        `;

        const viewport = document.createElement('div');
        viewport.className = 'w-full flex-1 overflow-auto flex items-center justify-center p-4 my-2';

        const svgClone = svgEl.cloneNode(true);
        svgClone.style.maxWidth = 'none';
        svgClone.style.transition = 'transform 0.12s ease-out';
        svgClone.style.transformOrigin = 'center center';

        // Paksa rasio aspek dari viewBox: tanpa ini, atribut width="100%" bawaan
        // mermaid (height null) membuat SVG meregang/distorsi memenuhi layar.
        const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
        if (vb && vb.width > 0 && vb.height > 0) {
            const availW = window.innerWidth * 0.94;
            const availH = window.innerHeight * 0.72;
            const scale = Math.min(availW / vb.width, availH / vb.height);
            svgClone.style.width = (vb.width * scale) + 'px';
            svgClone.style.height = (vb.height * scale) + 'px';
        } else {
            svgClone.style.width = '95%';
            svgClone.style.height = 'auto';
        }

        const updateTransform = () => {
            svgClone.style.transform = `scale(${zoomScale})`;
            const resetBtn = headerBar.querySelector('#fsReset');
            if (resetBtn) resetBtn.textContent = `${Math.round(zoomScale * 100)}%`;
        };

        viewport.appendChild(svgClone);
        overlay.appendChild(headerBar);
        overlay.appendChild(viewport);

        const closeFullscreen = () => {
            overlay.remove();
            document.removeEventListener('keydown', escHandler);
        };
        const escHandler = (e) => { if (e.key === 'Escape') closeFullscreen(); };
        document.addEventListener('keydown', escHandler);

        headerBar.querySelector('#fsClose').addEventListener('click', closeFullscreen);
        headerBar.querySelector('#fsZoomIn').addEventListener('click', () => { zoomScale = Math.min(zoomScale + 0.25, 3.5); updateTransform(); });
        headerBar.querySelector('#fsZoomOut').addEventListener('click', () => { zoomScale = Math.max(zoomScale - 0.25, 0); updateTransform(); });
        headerBar.querySelector('#fsReset').addEventListener('click', () => { zoomScale = 1; updateTransform(); });

        document.body.appendChild(overlay);
    };

    // Save to Local History
    const saveToHistory = (prompt, markdown) => {
        try {
            const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
            const titleMatch = markdown.match(/^#\s+(.+)$/m);
            const title = titleMatch ? titleMatch[1].trim() : prompt.slice(0, 40) + '...';
            history.unshift({
                id: Date.now(),
                title,
                prompt,
                markdown,
                date: new Date().toLocaleString('id-ID'),
                replikaMode: replikaMode,
                replikaUrl: replikaUrl,
                replikaTemplate: replikaTemplate,
                targetPlatform: targetPlatform,
                techStack: techStack
            });
            localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
        } catch (e) {
            console.error('Failed to save PRD history:', e);
        }
    };

    // Main Generate Handler
    if (btnGenerate) {
        btnGenerate.addEventListener('click', async () => {
            const prompt = promptInput ? promptInput.value.trim() : '';
            if (!prompt) {
                if (window.Swal) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Prompt Kosong',
                        text: 'Tuliskan ide aplikasi Anda terlebih dahulu pada panel kiri.',
                        background: '#0b0f17',
                        color: '#f8fafc',
                        confirmButtonColor: '#10b981'
                    });
                } else {
                    alert('Tuliskan ide aplikasi Anda terlebih dahulu.');
                }
                return;
            }

            // Switch view on mobile to result tab
            switchTab('result');

            // Replika Mode: valid target URL required
            if (replikaMode) {
                const urlValue = (replikaUrlEl && replikaUrlEl.value.trim()) || replikaUrl;
                if (!urlValue || !isValidUrl(urlValue)) {
                    showReplikaUrlError(true);
                    if (replikaToggle) replikaToggle.focus();
                    return;
                }
                replikaUrl = urlValue;
                showReplikaUrlError(false);
                saveReplikaSettings();
            } else {
                replikaUrl = '';
                saveReplikaSettings();
            }

            // UI State: Generating
            btnGenerate.disabled = true;
            if (generateText) generateText.textContent = 'Menyusun PRD...';
            if (generateSpinner) generateSpinner.classList.remove('hidden');
            setActionButtonsState(false);

            if (previewEmpty) previewEmpty.classList.add('hidden');
            if (prdPreview) {
                prdPreview.classList.add('hidden');
                prdPreview.innerHTML = '';
            }
            if (skeletonLoader) skeletonLoader.classList.remove('hidden');
            if (progressSteps) progressSteps.classList.remove('hidden');

            updateProgressStep(1, 'Analisis Ide & Struktur Domain', 25);

            try {
                setTimeout(() => updateProgressStep(2, 'Sintesis Skema & Spesifikasi API', 55), 1200);
                setTimeout(() => updateProgressStep(3, 'Merender Diagram Mermaid & Markdown', 85), 2600);

                const prdContent = await callAIEndpoint(prompt);
                if (!prdContent) throw new Error('AI tidak menghasilkan konten.');

                updateProgressStep(4, 'Selesai!', 100);

                if (skeletonLoader) skeletonLoader.classList.add('hidden');
                if (progressSteps) progressSteps.classList.add('hidden');

                await renderMarkdownPRD(prdContent);
                saveToHistory(prompt, prdContent);

                if (generationProgress) {
                    generationProgress.innerHTML = `<span class="text-xs text-emerald-400 font-semibold"><i class="fa-solid fa-check mr-1"></i> PRD Generated Successfully</span>`;
                }
                setActionButtonsState(true);

            } catch (err) {
                console.error('PRD Generation Error:', err);
                if (skeletonLoader) skeletonLoader.classList.add('hidden');
                if (progressSteps) progressSteps.classList.add('hidden');
                if (previewEmpty) previewEmpty.classList.remove('hidden');

                // Pesan error agar mudah dibaca oleh user
                let msg = err.message;
                if (msg.startsWith('The model did not return a valid PRD')) {
                    msg = 'Dokumen PRD yang dihasilkan tidak lengkap atau terpotong. Silakan tekan Generate PRD lagi.';
                } else if (msg.startsWith('Terpotong')) {
                    msg = `Dokumen terpotong (percobaan ${msg.slice(msg.indexOf('(')) + 1}). Silakan tekan Generate PRD lagi.`;
                } else if (msg.startsWith('Network error')) {
                    msg = 'Akses jaringan gagal (offline?). Cek koneksi internet dan ulangi lagi.';
                } else if (msg.startsWith('9Router error')) {
                    msg = 'Akses endpoint 9Router gagal. Cek URL dan kunci API.';
                } else if (/high demand|overloaded|temporarily unavailable|\b503\b/i.test(msg)) {
                    msg = 'Model AI sedang overload (503). Tunggu 1-2 menit lalu tekan Generate lagi, atau ganti model / pakai 9Router.';
                }

                if (generationProgress) {
                    generationProgress.innerHTML = `<span class="text-xs text-rose-400"><i class="fa-solid fa-triangle-exclamation mr-1"></i> ${msg}</span>`;
                }

                if (window.Swal) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Gagal Menghasilkan PRD',
                        text: msg,
                        background: '#0b0f17',
                        color: '#f8fafc',
                        confirmButtonColor: '#10b981'
                    });
                }
            } finally {
                btnGenerate.disabled = false;
                if (generateText) generateText.textContent = 'Generate Dokumen PRD';
                if (generateSpinner) generateSpinner.classList.add('hidden');
            }
        });
    }

    // Action: Copy PRD Markdown
    if (btnCopyPrd) {
        btnCopyPrd.addEventListener('click', async () => {
            if (!generatedMarkdown) return;
            const ok = await copyToClipboard(generatedMarkdown);
            const originalHtml = btnCopyPrd.innerHTML;
            btnCopyPrd.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i>';
            setTimeout(() => { btnCopyPrd.innerHTML = originalHtml; }, 1800);
            if (ok) showToast('success', 'PRD disalin ke clipboard');
            else showToast('error', 'Gagal menyalin ke clipboard');
        });
    }

    // Action: Download PDF
    if (btnDownloadPdf) {
        btnDownloadPdf.addEventListener('click', () => {
            if (!prdPreview || !generatedMarkdown) return;
            showToast('info', 'Menyiapkan file PDF...');
            if (window.html2pdf) {
                const opt = {
                    margin: [10, 10, 10, 10],
                    filename: `${getPrdTitle()}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true, logging: false },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                };
                html2pdf().set(opt).from(prdPreview).save().then(() => {
                    showToast('success', 'File PDF berhasil diunduh');
                }).catch((err) => {
                    console.error('PDF generation error:', err);
                    window.print();
                });
            } else {
                window.print();
            }
        });
    }

    // Action: Download DOCX / Word Document (.doc format with full Word styling)
    if (btnDownloadDocx) {
        btnDownloadDocx.addEventListener('click', () => {
            if (!generatedMarkdown) return;
            const docTitle = getPrdTitle();

            const clone = prdPreview.cloneNode(true);
            clone.querySelectorAll('button, .download-svg, [title*="Unduh"]').forEach(el => {
                const parentBox = el.closest('div');
                if (parentBox && parentBox.textContent.includes('Unduh Diagram')) {
                    parentBox.remove();
                } else {
                    el.remove();
                }
            });

            const wordContent = `
<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${docTitle}</title>
<style>
body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #1e293b; background: #ffffff; padding: 24px; }
h1 { font-size: 22pt; color: #0f172a; border-bottom: 2px solid #10b981; padding-bottom: 8px; margin-top: 10px; margin-bottom: 16px; font-weight: bold; }
h2 { font-size: 15pt; color: #059669; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 22px; margin-bottom: 10px; font-weight: bold; }
h3 { font-size: 12pt; color: #0f766e; margin-top: 16px; margin-bottom: 6px; font-weight: bold; }
p { margin-bottom: 10px; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 10pt; }
th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
th { background-color: #f1f5f9; color: #0f172a; font-weight: bold; }
tr:nth-child(even) { background-color: #f8fafc; }
pre, code { font-family: Consolas, 'Courier New', monospace; background: #f8fafc; border: 1px solid #e2e8f0; padding: 4px 6px; border-radius: 4px; font-size: 9.5pt; }
pre { padding: 12px; margin: 12px 0; overflow-x: auto; white-space: pre-wrap; }
ul, ol { margin-left: 24px; margin-bottom: 12px; }
li { margin-bottom: 4px; }
blockquote { border-left: 4px solid #10b981; padding-left: 12px; margin-left: 0; color: #475569; font-style: italic; }
</style>
</head>
<body>
${clone.innerHTML}
</body>
</html>`;

            const blob = new Blob(['\ufeff' + wordContent], { type: 'application/msword;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${docTitle}.doc`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('success', 'Dokumen Word berhasil diunduh');
        });
    }

    // Action: Download AGENTS.md
    if (btnDownloadAgents) {
        btnDownloadAgents.addEventListener('click', () => {
            if (!generatedMarkdown) return;

            // Section 8 is the last section of the PRD. The guide body inside it commonly
            // carries its own # / ## / ### titles — the old implementation cut off the
            // file at the first one. Now capture everything until the next real numbered
            // section (## 9+) or the end of the document.
            const lines = generatedMarkdown.split('\n');
            let inFence = false, capturing = false, out = [];
            for (const line of lines) {
                if (/^```/.test(line)) inFence = !inFence;
                if (!inFence) {
                    if (!capturing && /^##\s*8\b/.test(line)) { capturing = true; continue; }
                    if (capturing && /^##\s+([0-9]+)\./.test(line)) {
                        const num = parseInt(line.match(/^##\s+([0-9]+)\./)[1], 10);
                        if (num > 8) break;
                    }
                }
                if (capturing) out.push(line);
            }
let agentSection = normalizeMojibake(out.join("\n")
                .replace(/```[^\n]*\n?/g, '')
                .replace(/\n{3,}/g, '\n\n')
                .trim());

            // Hapus baris instruksi template (bukan konten nyata) jika disalin AI:
            const installLine = 'Include an execution guide block for AI coding agents (Cursor, Windsurf, OpenCode) for this project.';
            if (agentSection.startsWith(installLine)) {
                agentSection = agentSection.replace(installLine + '\n', '').trim();
            }

            // Common normalization for any section used
            const cleanMarkdown = (md) =>
                normalizeMojibake(md)
                    .replace(/```[^\n]*\n?/g, '')
                    .replace(/\n{3,}/g, '\n\n')
                    .trim();

            if (!agentSection) {
                const title = getPrdTitle();
                const cleaned = cleanMarkdown(generatedMarkdown);
                agentSection = `# AGENTS.md - Architecture & Coding Agent Guide\n\n> Auto-extracted from: ${title}\n> Targets: Claude Code, Cursor, OpenCode, Windsurf, Copilot\n\n${cleaned}`;
            } else if (!/^#\s/.test(agentSection)) {
                const title = getPrdTitle();
                const cleaned = cleanMarkdown(agentSection);
                agentSection = `# AGENTS.md - Architecture & Coding Agent Guide\n\n> Auto-extracted from: ${title}\n\n${cleaned}`;
            }

            // Append platform-specific execution notes when AI's own block lacks them.
            const standardNotes = getSection8Instructions().trim();
            const hasStandardNotes = standardNotes.split('\n')
                .some(l => l.trim().length > 8 && agentSection.includes(l.trim()));
            if (agentSection && !hasStandardNotes) {
                const heading = agentSection.match(/^#{3,4}[ \t].*Execution Notes for Agents[ \t]*$/im);
                if (heading) {
                    const bodyStart = heading.index + heading[0].length;
                    const rest = agentSection.slice(bodyStart);
                    const next = rest.search(/^#{2,4}[ \t]/m);
                    const at = next >= 0 ? bodyStart + next : agentSection.length;
                    agentSection = agentSection.slice(0, at).trimEnd()
                        + '\n' + standardNotes
                        + (next >= 0 ? '\n\n' + agentSection.slice(at).trimStart() : '');
                } else {
                    agentSection = agentSection + `\n\n### Execution Notes for Agents\n${getSection8Instructions()}\n`;
                }
            }

            const blob = new Blob([agentSection], { type: 'text/markdown;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'AGENTS.md';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(a.href);
            showToast('success', 'File AGENTS.md berhasil diunduh');
        });
    }

    // Action: Share PRD (Native Share or Copy Link)
    if (btnSharePrd) {
        btnSharePrd.addEventListener('click', async () => {
            if (!generatedMarkdown) return;
            const docTitle = getPrdTitle();
            const shareUrl = new URL(window.location.origin + window.location.pathname);
            if (promptInput && promptInput.value.trim()) {
                shareUrl.searchParams.set('prompt', promptInput.value.trim());
            }
            if (uiTheme && uiTheme.value) {
                shareUrl.searchParams.set('theme', uiTheme.value);
            }
            if (activeKits.size > 0) {
                shareUrl.searchParams.set('kits', [...activeKits].join(','));
            }

            if (navigator.share) {
                try {
                    await navigator.share({
                        title: docTitle,
                        text: `Dokumen PRD untuk ${docTitle.replace(/-/g, ' ')}`,
                        url: shareUrl.toString()
                    });
                    return;
                } catch (e) {
                    if (e.name !== 'AbortError') {
                        // fallback
                    } else {
                        return;
                    }
                }
            }

            const ok = await copyToClipboard(shareUrl.toString());
            if (ok) {
                showToast('success', 'Tautan PRD disalin ke clipboard');
            } else {
                showToast('warning', 'Gagal menyalin tautan');
            }
        });
    }

    // Navbar: API Key Management
    if (btnApiKey) {
        btnApiKey.addEventListener('click', async () => {
            if (!window.Swal) return;
            const currentKey = localStorage.getItem(API_KEY_STORAGE) || '';
            const { value: key } = await Swal.fire({
                title: 'Konfigurasi Google Gemini API Key',
                input: 'password',
                inputLabel: 'Masukkan Gemini API Key gratis Anda (Google AI Studio)',
                inputValue: currentKey,
                inputPlaceholder: 'AIzaSy...',
                showCancelButton: true,
                background: '#0b0f17',
                color: '#f8fafc',
                confirmButtonColor: '#10b981',
                cancelButtonColor: '#334155',
                confirmButtonText: 'Simpan',
                cancelButtonText: 'Batal'
            });

            if (key !== undefined) {
                localStorage.setItem(API_KEY_STORAGE, key.trim());
                Swal.fire({
                    icon: 'success',
                    title: 'API Key Disimpan',
                    timer: 1500,
                    showConfirmButton: false,
                    background: '#0b0f17',
                    color: '#f8fafc'
                });
            }
        });
    }

    // Navbar: 9Router Settings
    if (btnSettings) {
        btnSettings.addEventListener('click', async () => {
            if (!window.Swal) return;
            const currentUrl = localStorage.getItem(NINEROUTER_URL_STORAGE) || '';
            const currentKey = localStorage.getItem(NINEROUTER_KEY_STORAGE) || '';

            const { value: formValues } = await Swal.fire({
                title: 'Pengaturan 9Router & Proxy AI',
                html: `
                    <div class="space-y-3 text-left">
                        <div>
                            <label class="text-xs text-slate-400 block mb-1">Base URL (OpenAI-compatible)</label>
                            <input id="swal-9router-url" class="swal2-input !w-full !m-0 !bg-slate-800 !border-slate-700 !text-slate-100 !text-sm" placeholder="http://localhost:20128/v1" value="${currentUrl}">
                        </div>
                        <div>
                            <label class="text-xs text-slate-400 block mb-1">API Key (Opsional jika lokal)</label>
                            <input id="swal-9router-key" type="password" class="swal2-input !w-full !m-0 !bg-slate-800 !border-slate-700 !text-slate-100 !text-sm" placeholder="Bearer Token" value="${currentKey}">
                        </div>
                    </div>
                `,
                focusConfirm: false,
                showCancelButton: true,
                background: '#0b0f17',
                color: '#f8fafc',
                confirmButtonColor: '#10b981',
                cancelButtonColor: '#334155',
                confirmButtonText: 'Simpan',
                cancelButtonText: 'Batal',
                preConfirm: () => {
                    return [
                        document.getElementById('swal-9router-url').value.trim(),
                        document.getElementById('swal-9router-key').value.trim()
                    ];
                }
            });

            if (formValues) {
                const [url, key] = formValues;
                if (url) {
                    localStorage.setItem(NINEROUTER_URL_STORAGE, url);
                } else {
                    localStorage.removeItem(NINEROUTER_URL_STORAGE);
                }
                if (key) {
                    localStorage.setItem(NINEROUTER_KEY_STORAGE, key);
                } else {
                    localStorage.removeItem(NINEROUTER_KEY_STORAGE);
                }
                Swal.fire({
                    icon: 'success',
                    title: 'Pengaturan Disimpan',
                    timer: 1500,
                    showConfirmButton: false,
                    background: '#0b0f17',
                    color: '#f8fafc'
                });
            }
        });
    }

    // Navbar: PRD History — hapus satu, beberapa sekaligus (centang), atau semua
    if (btnHistory) {
        btnHistory.addEventListener('click', () => {
            if (!window.Swal) return;
            const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
            if (history.length === 0) {
                Swal.fire({
                    title: 'Riwayat Kosong',
                    text: 'Belum ada PRD yang pernah di-generate pada perangkat ini.',
                    icon: 'info',
                    background: '#0b0f17',
                    color: '#f8fafc',
                    confirmButtonColor: '#10b981'
                });
                return;
            }
            openHistoryModal();
        });

        const openHistoryModal = () => {
            const itemsHtml = () => {
                const currentHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
                return currentHistory.map((item, idx) => `
                    <div class="px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-left mb-1.5 flex items-center gap-2.5 group" data-idx="${idx}">
                        <input type="checkbox" class="hist-check w-4 h-4 accent-emerald-500 shrink-0 cursor-pointer" data-idx="${idx}" title="Pilih untuk hapus">
                        <div class="flex-1 min-w-0 flex items-baseline gap-2" onclick="handleHistorySelect('${idx}')">
                            <div class="text-sm font-semibold text-slate-100 group-hover:text-emerald-400 truncate cursor-pointer">${item.title}</div>
                            <div class="text-[10px] text-slate-500 shrink-0">${item.date}</div>
                        </div>
                        ${item.replikaMode ? `<span class="shrink-0 text-[10px] font-bold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded"><i class="fa-solid fa-clone mr-0.5"></i>Replika</span>` : ''}
                        <button type="button" class="text-slate-500 hover:text-red-400 hover:bg-red-500/10 p-1.5 rounded transition" onclick="handleHistoryDelete('${idx}', event)" title="Hapus riwayat">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                `).join('');
            };

            // Konfirmasi INLINE di dalam modal yang sama (SweetAlert2 tidak bisa
            // menumpuk popup: popup konfirmasi akan menutup modal daftar, sehingga
            // user menyangka datanya sudah terhapus). Daftar tetap dirender di
            // belakang panel konfirmasi — data jelas aman sampai user menekan Hapus.
            let pendingAction = null;
            const askDelete = (title, text, action) => {
                const container = Swal.getHtmlContainer();
                if (!container) return;
                pendingAction = action;
                container.querySelector('#histConfirmTitle').textContent = title;
                container.querySelector('#histConfirmText').textContent = text;
                container.querySelector('#histConfirm').classList.remove('hidden');
                container.querySelector('#histDeleteAll').classList.add('hidden');
                container.querySelector('#histDeleteSelected').classList.add('hidden');
                container.querySelector('#histSelectAll').disabled = true;
                container.querySelectorAll('.hist-check').forEach((cb) => { cb.disabled = true; });
            };
            const cancelDelete = () => {
                const container = Swal.getHtmlContainer();
                if (!container) return;
                pendingAction = null;
                container.querySelector('#histConfirm').classList.add('hidden');
                container.querySelector('#histDeleteAll').classList.remove('hidden');
                container.querySelector('#histSelectAll').disabled = false;
                container.querySelectorAll('.hist-check').forEach((cb) => { cb.disabled = false; });
                updateBulkBar(Swal.getHtmlContainer());
            };
            const updateBulkBar = (container) => {
                const boxes = Array.from(container.querySelectorAll('.hist-check'));
                const checked = boxes.filter((c) => c.checked).length;
                const btnSel = container.querySelector('#histDeleteSelected');
                if (btnSel) {
                    btnSel.classList.toggle('hidden', checked === 0);
                    if (checked > 0) btnSel.textContent = `Hapus Terpilih (${checked})`;
                }
                const selAll = container.querySelector('#histSelectAll');
                if (selAll) selAll.checked = boxes.length > 0 && checked === boxes.length;
            };

            // Hapus item dari localStorage, lalu refresh daftar IN-PLACE.
            const removeItems = (selector) => {
                const cur = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
                const updated = cur.filter((_, i) => !selector(i));
                if (updated.length === 0) {
                    localStorage.removeItem(HISTORY_KEY);
                    showToast('info', 'Seluruh riwayat PRD telah dihapus.');
                } else {
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
                    const container = Swal.getHtmlContainer();
                    if (container) container.querySelector('#histList').innerHTML = itemsHtml();
                }
            };

            Swal.fire({
                title: 'Riwayat PRD Tersimpan',
                html: `
                    <div id="histConfirm" class="hidden mb-2 p-2.5 bg-red-600/10 border border-red-500/30 rounded-lg">
                        <div id="histConfirmTitle" class="text-sm font-semibold text-red-400 mb-0.5">Hapus?</div>
                        <div id="histConfirmText" class="text-[11px] text-slate-400 mb-2"></div>
                        <div class="flex gap-1.5 justify-end">
                            <button type="button" id="histConfirmNo" class="px-2.5 py-1 text-[11px] font-semibold bg-slate-700 text-slate-200 rounded hover:bg-slate-600 transition">Batal</button>
                            <button type="button" id="histConfirmYes" class="px-2.5 py-1 text-[11px] font-semibold bg-red-600 text-white rounded hover:bg-red-500 transition">Hapus</button>
                        </div>
                    </div>
                    <div class="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-700">
                        <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                            <input type="checkbox" id="histSelectAll" class="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"> Pilih Semua
                        </label>
                        <div class="flex gap-1.5">
                            <button type="button" id="histDeleteSelected" class="hidden px-2.5 py-1 text-[11px] font-semibold bg-red-600/20 text-red-400 rounded hover:bg-red-600/30 transition">Hapus Terpilih</button>
                            <button type="button" id="histDeleteAll" class="px-2.5 py-1 text-[11px] font-semibold bg-red-600/20 text-red-400 rounded hover:bg-red-600/30 transition">Hapus Semua</button>
                        </div>
                    </div>
                    <div id="histList" class="max-h-80 overflow-y-auto pr-1">${itemsHtml()}</div>`,
                showCloseButton: true,
                showConfirmButton: false,
                background: '#0b0f17',
                color: '#f8fafc',
                didOpen: () => {
                    const container = Swal.getHtmlContainer();

                    container.querySelector('#histList').addEventListener('change', () => updateBulkBar(container));

                    container.querySelector('#histSelectAll').addEventListener('change', (e) => {
                        container.querySelectorAll('.hist-check').forEach((cb) => { cb.checked = e.target.checked; });
                        updateBulkBar(container);
                    });

                    container.querySelector('#histDeleteSelected').addEventListener('click', () => {
                        const idxs = Array.from(container.querySelectorAll('.hist-check'))
                            .filter((c) => c.checked)
                            .map((c) => parseInt(c.dataset.idx));
                        if (!idxs.length) return;
                        askDelete(`Hapus ${idxs.length} riwayat terpilih?`, 'Riwayat PRD yang dipilih akan dihapus secara permanen.', () => removeItems((i) => idxs.includes(i)));
                    });

                    container.querySelector('#histDeleteAll').addEventListener('click', () => {
                        askDelete('Hapus Semua Riwayat?', 'Seluruh riwayat PRD yang tersimpan di perangkat ini akan dihapus permanen.', () => removeItems(() => true));
                    });

                    container.querySelector('#histConfirmYes').addEventListener('click', () => {
                        const action = pendingAction;
                        pendingAction = null;
                        if (!action) return;
                        action();
                        // Setelah hapus: kembalikan toolbar bila masih ada sisa, atau tutup modal bila kosong
                        if (localStorage.getItem(HISTORY_KEY)) {
                            container.querySelector('#histConfirm').classList.add('hidden');
                            container.querySelector('#histDeleteAll').classList.remove('hidden');
                            container.querySelector('#histSelectAll').disabled = false;
                            container.querySelectorAll('.hist-check').forEach((cb) => { cb.disabled = false; cb.checked = false; });
                            container.querySelector('#histSelectAll').checked = false;
                            updateBulkBar(container);
                        } else {
                            Swal.close();
                        }
                    });

                    container.querySelector('#histConfirmNo').addEventListener('click', () => {
                        cancelDelete();
                    });

                    window.handleHistorySelect = (idx) => {
                        const cur = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
                        const selected = cur[parseInt(idx)];
                        if (selected) {

                            // Restore platform and tech stack
                            if (targetPlatformEl) targetPlatformEl.value = selected.targetPlatform || 'auto';
                            if (techStackEl) techStackEl.value = selected.techStack || 'auto';
                            isTechStackCustom = false;
                            function syncTechStackCustomUI() { if (techStackCustomEl) techStackCustomEl.classList.toggle('hidden', techStack !== 'custom'); }
                            syncTechStackCustomUI ? syncTechStackCustomUI() : updateTechStackInputVisibility();
                            
                            renderMarkdownPRD(selected.markdown);
                            if (previewEmpty) previewEmpty.classList.add('hidden');
                            if (generationProgress) {
                                generationProgress.innerHTML = `<span class="text-xs text-emerald-400 font-semibold">[Riwayat] ${selected.title}</span>`;
                            }
                            setActionButtonsState(true);
                            switchTab('result');
                            Swal.close();
                        }
                    };

                    window.handleHistoryDelete = (idx, e) => {
                        e.stopPropagation();
                        askDelete('Hapus Riwayat?', 'Riwayat PRD ini akan dihapus secara permanen.', () => removeItems((i) => i === parseInt(idx)));
                    };
                }
            });
        };
    }

    loadPlatformSettings();
    loadDesignKits();
    syncKitChips();
    console.log('LearnDev PRD Generator Initialized Successfully');
});
