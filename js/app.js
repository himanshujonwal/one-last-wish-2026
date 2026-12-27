(() => {
  const floatingLayer = document.getElementById('floatingLayer');
  const wishForm = document.getElementById('wishForm');
  const wishInput = document.getElementById('wishInput');
  const charCount = document.getElementById('charCount');
  const submitBtn = document.getElementById('submitBtn');
  const btnLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  const errorBanner = document.getElementById('errorBanner');
  const questionCard = document.getElementById('questionCard');
  const confirmationCard = document.getElementById('confirmationCard');
  const writeAnotherBtn = document.getElementById('writeAnotherBtn');

  // Create romantic floating hearts and subtle sparkles
  function spawnFloatingItems() {
    if (!floatingLayer) return;
    const symbols = [
      { char: '♡', isSparkle: false },
      { char: '♥', isSparkle: false },
      { char: '✦', isSparkle: true },
      { char: '✧', isSparkle: true },
      { char: '♡', isSparkle: false }
    ];
    const count = window.innerWidth < 600 ? 14 : 22;

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      const pick = symbols[i % symbols.length];
      el.className = pick.isSparkle ? 'float-item sparkle' : 'float-item';
      el.textContent = pick.char;
      const size = pick.isSparkle ? 10 + Math.random() * 10 : 12 + Math.random() * 14;
      const duration = 12 + Math.random() * 14;
      const delay = -(Math.random() * duration);
      el.style.left = `${Math.random() * 100}%`;
      el.style.fontSize = `${size}px`;
      el.style.animationDuration = `${duration}s`;
      el.style.animationDelay = `${delay}s`;
      el.style.setProperty('--sway', `${(Math.random() - 0.5) * 60}px`);
      el.style.setProperty('--max-opacity', (0.22 + Math.random() * 0.35).toFixed(2));
      floatingLayer.appendChild(el);
    }
  }

  // Celebratory heart burst on successful send
  function triggerHeartBurst(originEl) {
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const hearts = ['💗', '💖', '💕', '✨', '💌', '❤️'];

    for (let i = 0; i < 18; i++) {
      const node = document.createElement('span');
      node.className = 'burst-heart';
      node.textContent = hearts[i % hearts.length];
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 110;
      node.style.left = `${cx}px`;
      node.style.top = `${cy}px`;
      node.style.setProperty('--bx', `${Math.cos(angle) * dist}px`);
      node.style.setProperty('--by', `${Math.sin(angle) * dist - 40}px`);
      node.style.setProperty('--br', `${(Math.random() - 0.5) * 50}deg`);
      document.body.appendChild(node);
      setTimeout(() => node.remove(), 1250);
    }
  }

  function showError(msg) {
    if (!errorBanner) return;
    errorBanner.textContent = msg;
    errorBanner.hidden = false;
  }

  function clearError() {
    if (!errorBanner) return;
    errorBanner.hidden = true;
    errorBanner.textContent = '';
  }

  if (wishInput && charCount) {
    wishInput.addEventListener('input', () => {
      charCount.textContent = `${wishInput.value.length} / 4000`;
      if (wishInput.value.trim().length > 0) {
        clearError();
      }
    });
  }

  if (wishForm) {
    wishForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearError();

      const answer = wishInput.value.trim();
      if (!answer) {
        showError('Please write a few words from your heart before sending 💗');
        wishInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.classList.add('loading');
      if (btnLabel) btnLabel.textContent = 'Sending your wish...';

      try {
        const res = await fetch('/.netlify/functions/submit-wish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            answer,
            submittedAt: new Date().toISOString()
          })
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || 'Could not send right now. Please try again in a moment.');
        }

        triggerHeartBurst(submitBtn);
        setTimeout(() => {
          questionCard.hidden = true;
          confirmationCard.hidden = false;
        }, 280);
      } catch (err) {
        showError(err.message || 'Something went wrong. Please try again.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('loading');
        if (btnLabel) btnLabel.textContent = 'Send Your Answer 💌';
      }
    });
  }

  if (writeAnotherBtn) {
    writeAnotherBtn.addEventListener('click', () => {
      wishInput.value = '';
      charCount.textContent = '0 / 4000';
      clearError();
      confirmationCard.hidden = true;
      questionCard.hidden = false;
      wishInput.focus();
    });
  }

  spawnFloatingItems();
})();
