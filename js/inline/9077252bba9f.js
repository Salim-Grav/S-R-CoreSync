
/* sr-contact-endpoint v2 */
window.__SR_CONTACT_ENDPOINT__ = 'https://sr-lead-capture.sr-coresync.workers.dev/lead';

window.submitContactForm = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    var form = (event && event.target) || document.querySelector('form.form-cta');
    if (!form) return;

    var btn = form.querySelector('button[type="submit"], input[type="submit"]');
    var label = btn ? (btn.innerHTML || btn.value) : '';
    if (btn) btn.disabled = true;

    function val(id, name) {
        var el = document.getElementById(id) || form.querySelector('[name="' + name + '"]');
        return el ? String(el.value || '').trim() : '';
    }

    var raw = {
        name: val('contact-name', 'name'),
        email: val('contact-email', 'email'),
        country: val('contact-country', 'country'),
        phone: val('contact-phone', 'phone'),
        service: val('contact-service', 'service'),
        budget: val('contact-budget', 'budget'),
        message: val('contact-details', 'details') || val('', 'message'),
        lang: document.documentElement.lang || 'ar',
        sourceUrl: location.href
    };

    // Worker schema (whitelisted fields).
    var workerPayload = {
        clientName: raw.name,
        email: raw.email,
        phone: raw.phone,
        companyName: raw.country,
        language: (raw.lang || 'ar').slice(0, 8),
        channel: 'contact-form',
        sourceUrl: raw.sourceUrl,
        notes: [
            raw.service ? ('Service: ' + raw.service) : '',
            raw.budget ? ('Budget: ' + raw.budget) : '',
            raw.message ? ('Details: ' + raw.message) : ''
        ].filter(Boolean).join(' | '),
        website: ''
    };

    // Consent is evidence, not a note: send it as a structured record so the
    // worker stores the decision, the policy version and the page, without
    // copying any personal detail into a free-text field.
    var consentBox = form.querySelector('[name="consent"]');
    if (consentBox) {
        workerPayload.consent = {
            purpose: 'contact-form',
            granted: !!consentBox.checked,
            policyVersion: '2026-12-04',
            language: workerPayload.language,
            sourceUrl: raw.sourceUrl
        };
    }

    async function post(url, body) {
        var res = await fetch(url, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res;
    }

    var sent = false;
    try {
        await post(window.__SR_CONTACT_ENDPOINT__, workerPayload);
        sent = true;
    } catch (primaryError) {
        // Never place personal details in an email URL or forward them to a
        // local development webhook. Keep the form intact so the visitor can retry.
        console.error('Contact submission failed; form data was retained.');
    }

    if (btn) { btn.disabled = false; if (btn.tagName === 'BUTTON') btn.innerHTML = label; else btn.value = label; }

    if (sent) {
        alert('\u0634\u0643\u0631\u0627\u064b \u0644\u062a\u0648\u0627\u0635\u0644\u0643 \u0645\u0639 S&R CoreSync Intelligent Solutions - Connected Systems! \u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 \u0637\u0644\u0628\u0643 \u0648\u0633\u064a\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0627\u0644\u0634\u0631\u064a\u0643\u0627\u0646 \u0627\u0644\u0645\u0624\u0633\u0633\u0627\u0646 \u0642\u0631\u064a\u0628\u0627\u064b.');
        form.reset();
    } else {
        alert(form.getAttribute('data-error-msg') || 'Unable to send the request. Your entries remain in the form; please try again.');
    }
};

if (typeof window.openPublishSoftwareModal !== 'function') {
    window.openPublishSoftwareModal = function () {
        if (typeof window.sendDirectInfoEmail === 'function') {
            window.sendDirectInfoEmail('\u0646\u0634\u0631 \u0627\u0644\u0628\u0631\u0645\u062c\u064a\u0627\u062a \u0639\u0628\u0631 S&R CoreSync');
        } else {
            window.location.href = 'mailto:info@sr-coresync.com?subject=' +
                encodeURIComponent('Publish software with S&R CoreSync');
        }
    };
}
