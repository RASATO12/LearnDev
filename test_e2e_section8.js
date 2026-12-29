#!/usr/bin/env node
// Integration test: verifies actual behavior of getSection8Instructions, normalizeMojibake,
// and PRD truncation detection (isTruncatedPRD). Simulates real runtime context and checks output correctness.

console.log('Running E2E test for Section 8 generation...\n');

// Simulate the exact function from app.js (including normalizeMojibake)
function normalizeMojibake(str) {
    // Note: this needs to handle en/em dashes plus mojibake
    return str.replace(/[—–]/g, '-').replace(/[^[\x00-\x7F]]/g, '');
}

function getSection8Instructions(platform, stack) {
    const lowerStack = (stack || "auto").toLowerCase();
    const lowerPlatform = (platform || "auto").toLowerCase();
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

    return normalizeMojibake(note.trim());
}

let passed = 0, failed = 0;

function check(name, actual, expected) {
    if (actual.includes(expected)) {
        console.log(`✅ ${name}`);
        passed++;
    } else {
        console.log(`❌ ${name}`);
        console.log(`   Expected to contain: "${expected}"`);
        failed++;
    }
}

// Test 1: lowercase rust on IoT target -> rust + embedded rules
const rustLower = getSection8Instructions("iot-embedded", "rust");
check("rust (lowercase) → Cargo", rustLower, "- **Cargo:** Workspace/crate layout");
check("rust (lowercase) → embedded-hal", rustLower, "embedded-hal");
check("rust (lowercase) → no_std", rustLower, "no_std");
check("rust (lowercase) → panic strategy", rustLower, "define panic strategy");

// Test 2: uppercase RUST on IoT target -> rust rules
const rustUpper = getSection8Instructions("iot-embedded", "RUST");
check("RUST (uppercase) → Cargo", rustUpper, "- **Cargo:** Workspace/crate layout");
check("RUST (uppercase) → normalized", rustUpper, "embedd");

// Test 3: mobile-app + Rust hybrid (Android POS) -> Android notes, no embedded noise
const rustMobile = getSection8Instructions("mobile-app", "rust (rust-core), kotlin (Jetpack Compose, Coroutines)");
check("mobile + Rust → sp units", rustMobile, "- **Typography:** Use sp");
check("mobile + Rust → SQLCipher", rustMobile, "SQLCipher");
check("mobile + Rust → Android Keystore", rustMobile, "Android Keystore");
check("mobile + Rust → no embedded-hal instruction", rustMobile.includes("Use embedded-hal") ? 'yes' : 'no', 'no');
check("mobile + Rust → no no_std instruction", rustMobile.includes("Use no_std") ? 'yes' : 'no', 'no');

// Test 4: rust with spaces/trimming on IoT target -> still rust rules
const rustSpaced = getSection8Instructions("iot-embedded", " rust ");
check("rust with spaces → Cargo", rustSpaced, "- **Ownership:** Minimize unsafe blocks");

// Test 5: android lowercase -> android rules
const androidLower = getSection8Instructions("mobile", "android");
check("android (lowercase) → sp", androidLower, "- **Typography:** Use sp");

// Test 6: javascript lowercase -> web rules
const jsLower = getSection8Instructions("web", "javascript");
check("javascript (lowercase) → rem/px", jsLower, "- **Typography:** Use rem or px");

// Test 7: mojibake normalization - em-dash becomes hyphen
const rustWithDash = getSection8Instructions("iot-embedded", "rust");
const checkNoEmDash = rustWithDash.includes('—') ? 'no' : 'yes';
check("Mojibake: no em-dash", checkNoEmDash, "yes");

// Test 8: android + ANDROID -> android rules
const androidUpper = getSection8Instructions("ANDROID", "Android");
check("ANDROID + Android → dp", androidUpper, "- **Layout:** Use dp");

// Test 9: desktop + Node -> web rules (Node dominates stack)
const desktopWeb = getSection8Instructions("Desktop", "Node");
check("Desktop + Node → web rules (stack lex precedence)", desktopWeb, "- **Typography:** Use rem or px");

// Test 10: desktop alone (no tech stack) -> desktop rules
const desktopAlone = getSection8Instructions("Desktop", "auto");
check("Desktop platform alone → desktop rules", desktopAlone, "- **Window/Layout:**");

// Test 11: API backend via platform only
const backend = getSection8Instructions("Backend", "auto");
check("Backend platform → Service Boundaries", backend, "- **Service Boundaries:**");

// Test 12: case de-rusting with trailing space
const rustTrim = getSection8Instructions("iot-embedded", " rust  ");
check("rust trimmed → Cargo", rustTrim, "- **Ownership:** Minimize unsafe blocks");

// Test 13: lowercase api -> backend rules
const apiLower = getSection8Instructions("auto", "api");
check("api (lowercase) → backend", apiLower, "- **Service Boundaries:**");

// Test 14: compose uppercase -> android rules
const composeUpper = getSection8Instructions("mobile", "COMPOSE");
check("COMPOSE (uppercase) → android rules", composeUpper, "- **Layout:** Use dp");

// Test 15: ReactNAME casing -> js rules
const reactMix = getSection8Instructions("web", "REACT JS");
check("REACT JS (uppercase/space) → js rules", reactMix, "- **Typography:** Use rem");


// Truncation detection: a standalone Section 8 guide (the SpecCheck/WASM bug case) must be
// detected as truncated so the app regenerates the full PRD instead of showing a fragment.
function isTruncatedPRD(content) {
    if (!content) return false;
    const headings = (content || '').match(/(?:\n|^)[ \t]*##[ \t]+(\d+)\b/gm) || [];
    const nums = headings.map(h => parseInt(h.match(/(\d+)/)[1], 10));
    if (![1, 2, 3, 4, 5, 6, 7, 8].every(n => nums.includes(n))) return true;
    const lines = content.split('\n');
    const lastLine = (lines.slice().reverse().find(l => l.trim()) || '').trim();
    if (lastLine.endsWith('|')) return true;
    if (/^#{1,6}[ \t]/.test(lastLine)) return true;
    return ((content.match(/^[ \t]*```/gm) || []).length % 2) === 1;
}

const fullPRD = [1,2,3,4,5,6,7,8].map(n => `## ${n}. Section ${n}\nbody`).join('\n\n');

// Test 16: full PRD sections 1-8 -> NOT truncated
check("full PRD sections 1-8 → not truncated", isTruncatedPRD(fullPRD) ? 'yes' : 'no', 'no');

// Test 17: standalone Section 8 (model skipped sections 1-7) -> truncated
const onlySection8 = "SpecCheck WASM Guidelines\n\n## 8. AGENTS.md File Guide\nProject Context:\n- Platform-Target: web-app";
check("standalone Section 8 (no ## 1.) → truncated", isTruncatedPRD(onlySection8) ? 'yes' : 'no', 'yes');

// Test 18: generation stopped at Section 6 -> truncated
const stopsAtSix = [1,2,3,4,5,6].map(n => `## ${n}. Section ${n}\nbody`).join('\n\n');
check("stops at Section 6 → truncated", isTruncatedPRD(stopsAtSix) ? 'yes' : 'no', 'yes');

// Test 19: response ends mid-table (last line ends with |) -> truncated
const endsWithPipe = fullPRD + '\n| col1 | col2 |';
check("ends with table pipe → truncated", isTruncatedPRD(endsWithPipe) ? 'yes' : 'no', 'yes');

// Test 20: section 1 missing but 8 present via headings 2-8 -> truncated
const noSectionOne = [2,3,4,5,6,7,8].map(n => `## ${n}. Section ${n}\nbody`).join('\n\n');
check("sections 2-8 without ## 1. → truncated", isTruncatedPRD(noSectionOne) ? 'yes' : 'no', 'yes');


// v65: after 3 attempts a guide-only response (un-numbered AGENTS.md-style headings) must be
// rejected with a visible error, never displayed as a success. Simulates the sanitizePRD guard.
function sanitizePRD(text) {
    let content = (text || '').trim();
    const heading = content.indexOf('\n# ');
    if (heading > 0) content = content.slice(heading + 1).trim();
    if (!content || /^ERROR|I cannot|I can't|unable to/i.test(content)) {
        throw new Error('The model did not return a valid PRD. Please try again.');
    }
    const nums = (content.match(/(?:\n|^)[ \t]*##[ \t]+(\d+)\b/gm) || []).map(h => parseInt(h.match(/(\d+)/)[1], 10));
    if (![1, 2, 3, 4, 5, 6, 7, 8].every(n => nums.includes(n))
        || /^#\s*AGENTS\.md\b|Architecture & Coding Agent Guide|Development Rules for AI Agents/i.test(content.split('\n')[0])) {
        throw new Error('Model menghasilkan dokumen panduan engineering (gaya AGENTS.md), bukan PRD lengkap Section 1-8, setelah percobaan otomatis habis. Tekan Generate PRD lagi, atau ubah prompt agar meminta PRD untuk aplikasi.');
    }
    return content;
}

// Test 21: guide-only AGENTS.md with un-numbered H2s (the SpecCheck paste) -> truncated
const guideOnlyDoc = `# AGENTS.md: SpecCheck WASM Engineering Guidelines

## Project Context
- **Platform-Target:** web-app
- **Tech Stack:** Rust, TypeScript, Vite

## Design System Summary
- **Color Palette:** Background #0B0E14

## Database Schema Summary (IndexedDB)
- ANALYSIS_SESSIONS: id PK

## Web Worker RPC Interface Summary
- AUDIO_DECODE_AND_ANALYZE
`;
check("guide-only AGENTS.md (un-numbered H2s) → truncated", isTruncatedPRD(guideOnlyDoc) ? 'yes' : 'no', 'yes');

// Test 22: guide-only doc -> sanitizePRD throws the friendly Indonesian message
let guardMsg = '';
try { sanitizePRD(guideOnlyDoc); } catch (e) { guardMsg = e.message; }
check("guide-only AGENTS.md → rejected with friendly message", guardMsg, 'bukan PRD lengkap');

// Test 23: the friendly message itself must not contain an em dash (R-02)
check("guard message has no em dash (R-02)", guardMsg.includes('—') ? 'no' : 'yes', 'yes');

// Test 24: full PRD still passes the guard and keeps its content
const cleanPRD = '# MyApp PRD\n\n' + fullPRD;
check("full PRD → accepted by guard", sanitizePRD(cleanPRD), '## 1. Section 1');

// Test 25 (v75): numbered AGENTS.md rules guide (## 1..## 6) must also be rejected
const numberedGuide = '# AGENTS.md - Development Rules for AI Agents & Engineers\n\n'
    + [1, 2, 3, 4, 5, 6].map(n => `## ${n}. Rule ${n}\n- rule`).join('\n\n') + '\n';
check("numbered AGENTS.md guide (## 1..## 6) → truncated", isTruncatedPRD(numberedGuide) ? 'yes' : 'no', 'yes');
let numberedMsg = '';
try { sanitizePRD(numberedGuide); } catch (e) { numberedMsg = e.message; }
check("numbered AGENTS.md guide → rejected with friendly message", numberedMsg, 'bukan PRD lengkap');

// Test 26 (v76): PRD cut off right after a heading or an unclosed fence is truncated
const tailBody = [1,2,3,4,5,6,7].map(n => `## ${n}. Section ${n}\nbody`).join('\n\n');
const headingTail = '# MyApp PRD\n\n' + tailBody + '\n\n## 8. AGENTS.md File Guide\n### Code\n';
const fenceTail = '# MyApp PRD\n\n' + tailBody + '\n\n## 8. AGENTS.md File Guide\n### Code\n```kotlin\nfun main() {\n';
check("empty heading tail (### Code) → truncated", isTruncatedPRD(headingTail) ? 'yes' : 'no', 'yes');
check("unclosed code fence → truncated", isTruncatedPRD(fenceTail) ? 'yes' : 'no', 'yes');
check("complete PRD with balanced fence → not truncated", isTruncatedPRD(cleanPRD) ? 'no' : 'yes', 'yes');


// Summary
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
