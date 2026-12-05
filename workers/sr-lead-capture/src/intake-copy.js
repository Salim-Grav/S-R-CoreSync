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
 * `INTAKE_FALLBACK_LOCALES` names the languages the site publishes but this
 * assistant does not yet ask questions in: ckb, ku, ga, mt. A visitor who lands
 * there gets English with `languageFallback: true`, and the page says so, because
 * a rough translation of the one question a client answers to start a paid
 * engagement is worse than a language they can read and a visible notice.
 */

import { INTAKE_COPY_EXTRA } from './intake-copy-a.js';
import { INTAKE_COPY_B } from './intake-copy-b.js';

export const INTAKE_FALLBACK_LOCALES = ['ckb', 'ku', 'ga', 'mt'];

export const INTAKE_COPY_LOCALES = Object.assign({}, INTAKE_COPY_EXTRA, INTAKE_COPY_B);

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
    'serviceLabel', 'voiceNote', 'notFound'
];
