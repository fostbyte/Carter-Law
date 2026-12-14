(() => {
    // Accessible mobile menu toggle
    const navMenu = document.querySelector('.nav-menu');
    const navToggle = document.querySelector('.nav-toggle');

    if (navToggle && navMenu) {
        const setMenuOpen = (open) => {
            navMenu.classList.toggle('active', open);
            navToggle.setAttribute('aria-expanded', String(open));
        };

        navToggle.addEventListener('click', () => {
            setMenuOpen(!navMenu.classList.contains('active'));
        });

        navMenu.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navMenu.classList.contains('active')) {
                setMenuOpen(false);
                navToggle.focus();
            }
        });

        document.addEventListener('click', (e) => {
            if (
                navMenu.classList.contains('active') &&
                !navMenu.contains(e.target) &&
                !navToggle.contains(e.target)
            ) {
                setMenuOpen(false);
            }
        });
    }

    // Smooth scrolling for valid in-page anchor links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // Contact inquiry form: accessible validation + Netlify Forms AJAX submission
    const form = document.getElementById('inquiry-form');
    if (!form) return;

    const submitBtn = document.getElementById('inquiry-submit');
    const statusBox = document.getElementById('form-status');
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();

    const linkError = (el, shown) => {
        const errorId = el.dataset.error;
        if (!errorId) return;
        const ids = (el.getAttribute('aria-describedby') || '')
            .split(/\s+/)
            .filter((id) => id && id !== errorId);
        if (shown) ids.push(errorId);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
    };

    const updateFieldAria = (el) => {
        if (!el.matches?.('input, select, textarea')) return;

        if (el.type === 'radio') {
            const fieldset = el.closest('.form-fieldset');
            const group = form.querySelectorAll(`input[name="${CSS.escape(el.name)}"]`);
            const anyChecked = [...group].some((r) => r.checked);
            if (fieldset) fieldset.classList.toggle('has-error', !anyChecked);
            group.forEach((r) => {
                r.setAttribute('aria-invalid', anyChecked ? 'false' : 'true');
                linkError(r, !anyChecked);
            });
            return;
        }

        const isInvalid = supportsUserInvalid
            ? el.matches(':user-invalid')
            : !el.validity.valid;

        if (!supportsUserInvalid) {
            el.classList.toggle('user-invalid-fallback', isInvalid);
            el.classList.toggle('user-valid-fallback', !isInvalid);
        }

        el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
        linkError(el, isInvalid);
    };

    // Initialize every field at aria-invalid="false"
    form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type !== 'hidden') el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener('blur', (e) => {
        const el = e.target;
        if (!el.matches?.('input, select, textarea') || el.type === 'hidden') return;
        if (!supportsUserInvalid) {
            const state = dirtyState.get(el) || { interacted: false, blurred: false };
            state.blurred = true;
            dirtyState.set(el, state);
            if (state.interacted) updateFieldAria(el);
        } else {
            updateFieldAria(el);
        }
    }, true);

    form.addEventListener('input', (e) => {
        const el = e.target;
        if (!el.matches?.('input, select, textarea') || el.type === 'hidden') return;
        if (!supportsUserInvalid) {
            const state = dirtyState.get(el) || { interacted: false, blurred: false };
            state.interacted = true;
            dirtyState.set(el, state);
            if (state.blurred) updateFieldAria(el);
        } else if (el.getAttribute('aria-invalid') === 'true' || el.matches(':user-invalid')) {
            updateFieldAria(el);
        }
    });

    form.addEventListener('change', (e) => {
        if (e.target.type === 'radio') updateFieldAria(e.target);
    });

    form.addEventListener('invalid', (e) => {
        const el = e.target;
        if (!supportsUserInvalid) {
            dirtyState.set(el, { interacted: true, blurred: true });
        }
        updateFieldAria(el);
    }, true);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const originalLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending Inquiry...';
        statusBox.hidden = true;
        statusBox.className = 'form-status';

        try {
            const body = new URLSearchParams(new FormData(form)).toString();
            const response = await fetch('/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body,
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            form.reset();
            form.querySelectorAll('input, select, textarea').forEach((el) => {
                if (el.type !== 'hidden') {
                    el.setAttribute('aria-invalid', 'false');
                    el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
                    linkError(el, false);
                }
            });
            form.querySelectorAll('.form-fieldset.has-error').forEach((fs) => fs.classList.remove('has-error'));

            statusBox.textContent = 'Thank you! Your inquiry has been sent to Carter Law & Associates. Our office will follow up with you during business hours.';
            statusBox.classList.add('is-success');
            statusBox.hidden = false;
        } catch {
            statusBox.innerHTML = 'We could not send your inquiry right now. Please try again, call <a href="tel:+17138997044">(713) 899-7044</a>, or email <a href="mailto:jcarter@jmcarterlaw.com">jcarter@jmcarterlaw.com</a> directly.';
            statusBox.classList.add('is-error');
            statusBox.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
})();
