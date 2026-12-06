/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 *
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * ==============================================================================
 */

/**
 * Intake copy, merged table.
 *
 * All 32 published locales are covered. `INTAKE_REVIEW_PENDING` lists the four
 * that still need a native read-through (ckb, ku, ga, mt): they were written as
 * short, plain sentences so a single odd word cannot change the meaning of the
 * whole question, but they have not been reviewed by a speaker. Treat that as the
 * one open quality item in this file, not as a finished translation.
 */

import { INTAKE_COPY_EXTRA } from './intake-copy-a.js';
import { INTAKE_COPY_B } from './intake-copy-b.js';
import { INTAKE_COPY_C } from './intake-copy-c.js';
import { INTAKE_COPY_FILES } from './intake-copy-files.js';
import { INTAKE_COPY_PAGE } from './intake-copy-page.js';
import { INTAKE_COPY_D } from './intake-copy-d.js';

export { INTAKE_COPY_PAGE };

// Every published locale now answers in its own language. The four in
// INTAKE_REVIEW_PENDING are written but not yet read by a native speaker; the
// owner asked for full coverage, and the honest place to record the remaining
// risk is here rather than in a chat message that scrolls away.
export const INTAKE_REVIEW_PENDING = ['ckb', 'ku', 'ga', 'mt', 'el', 'tr'];

export const INTAKE_FALLBACK_LOCALES = [];

export const INTAKE_COPY_LOCALES = Object.assign(
    {}, INTAKE_COPY_EXTRA, INTAKE_COPY_B, INTAKE_COPY_C, INTAKE_COPY_D);

// The document strings live in their own table; fold them in so a caller never has
// to know that one feature's copy is loaded differently from the rest.
Object.keys(INTAKE_COPY_LOCALES).forEach(function (locale) {
    const extra = INTAKE_COPY_FILES[locale] || INTAKE_COPY_FILES.en;
    const page = INTAKE_COPY_PAGE[locale] || INTAKE_COPY_PAGE.en;
    INTAKE_COPY_LOCALES[locale] = Object.assign({}, INTAKE_COPY_LOCALES[locale], extra, page);
});

// Every locale must carry the same keys, or a question silently renders as
// `undefined` for one language only — the kind of bug that reaches a client.
export const INTAKE_COPY_KEYS = [
    'title', 'intro',
    'goal', 'goalHint', 'current', 'currentHint', 'deadline', 'deadlineHint',
    'systems', 'systemsHint', 'platforms', 'platformsHint',
    'processes', 'processesHint', 'reports', 'reportsHint',
    'risks', 'risksHint', 'identities', 'identitiesHint',
    'brand', 'brandHint', 'catalog', 'catalogHint',
    'done', 'confirm', 'confirmed', 'clientLabel', 'inferredLabel',
    'serviceLabel', 'voiceNote', 'notFound',
    'fileLabel', 'fileNote',
    'start', 'next', 'placeholder', 'privacy', 'record', 'stop', 'sending',
    'answerFirst', 'noMic', 'recording', 'voiceReceived', 'voiceOff',
    'fileTooLarge', 'sendFailed'
];
