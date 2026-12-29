import type { ButtonMechanicType, TemplateLanguage } from '../types/domain';

export interface MechanicDescriptor {
  id: ButtonMechanicType;
  titleFa: string;
  badgeFa: string;
  descriptionFa: string;
  emoji: string;
}

export const BUTTON_MECHANICS: MechanicDescriptor[] = [
  {
    id: 'classic-grow',
    titleFa: 'بزرگ‌شونده کلاسیک (تم اصلی نسیم)',
    badgeFa: 'کلاسیک محبوب',
    descriptionFa:
      'با هر بار زدن روی «نه»، دکمه نه کوچک‌تر و لرزان می‌شود و دکمه «بله» بزرگ‌تر و درخشان‌تر می‌شود.',
    emoji: '💗',
  },
  {
    id: 'runaway-dodge',
    titleFa: 'فرار هوشمند از موس (غیرقابل کلیک!)',
    badgeFa: 'پیشنهاد ویژه',
    descriptionFa:
      'به محض نزدیک شدن موس یا انگشت به گزینه «نه»، دکمه نرم فرار می‌کند و اصلاً اجازه کلیک شدن نمی‌دهد!',
    emoji: '🏃‍♂️',
  },
  {
    id: 'magic-flip-clones',
    titleFa: 'شعبده سه‌بعدی و همزادهای «بله»',
    badgeFa: 'خلاقیت اختصاصی ۱',
    descriptionFa:
      'با رفتن سراغ «نه»، دکمه‌های کوچک «بله 💖» دور کارت ظاهر می‌شوند و در نهایت خود «نه» هم با چرخش ۳بعدی تبدیل به «بله صددرصد!» می‌شود!',
    emoji: '🪄',
  },
  {
    id: 'broken-hinge-parachute',
    titleFa: 'لولای شکسته و فرار با چتر نجات',
    badgeFa: 'خلاقیت اختصاصی ۲',
    descriptionFa:
      'بار اول جای دکمه‌ها عوض می‌شود، بار دوم پیچ دکمه «نه» شل و کج می‌شود و بار سوم با چتر نجات 🪂 از صفحه به مرخصی می‌رود!',
    emoji: '🪂',
  },
];

/**
 * Open/Closed Strategy Pattern:
 * Each strategy generates ONLY the self-contained client-side JS needed for that single mechanic,
 * implementing `initMechanic({ btnYes, btnNo, buttonArea, subtextHint, playPopSound, spawnFloatingEmoji, onYesSelected })`
 * and returning `{ cleanup, reset }`.
 */
export function buildMechanicScript(
  mechanic: ButtonMechanicType,
  lang: TemplateLanguage
): string {
  const isFa = lang === 'fa';

  const noPhrases = isFa
    ? [
        'نه 🙈',
        'مطمئنی؟ 🥺',
        'یه بار دیگه فکر کن! 🌸',
        'واقعاً واقعاً نه؟ ✨',
        'دلم می‌شکنه‌ها! 💫',
        'نگاه کن دکمه بله چقدر قشنگه! 👈',
        'فقط یک قرار خیلی بهش خوش می‌گذره! 🌷',
        'دستت اشتباهی خورد آره؟ 😜',
        'قول می‌دم بهترین روز بشه! 🥰',
        'سرنوشت میگه بزن روی بله! 🚀',
      ]
    : [
        'No 🙈',
        'Are you sure? 🥺',
        'Think again! 🌸',
        'Really really? ✨',
        "Don't tease my hopes! 💫",
        'Look at that glowing Yes button! 👉',
        'Just one wonderful evening! 🌷',
        "You're misclicking, right? 😜",
        "It'll be unforgettable! 🥰",
        'Okay, destiny says click YES! 🚀',
      ];

  const hintPhrases = isFa
    ? [
        '(انتخاب با خودته... ولی یه راهنمایی: یکی از دکمه‌ها خیلی جذاب‌تره! 😉)',
        'نکنه موس یا انگشتت سر خورد؟ 🤔',
        'ببین دکمه «نه» چقدر تنها و مظلوم شد...',
        'ستاره‌ها هم دارن به دکمه «بله» اشاره می‌کنن ✨',
        'یه گپ‌وگفت صمیمی و کلی لبخند تضمین شده است! 🌸',
        'فقط بزن روی بله، قراره خیلی خوش بگذره! ❤️',
      ]
    : [
        '(Choose wisely... hint: one button is clearly superior! 😉)',
        'Wait, are your fingers slipping? 🤔',
        'Look how lonely the No button is getting...',
        'The stars are gently nudging you towards Yes ✨',
        'Heartfelt conversations and smiles guaranteed! 🌸',
        "Just say Yes, it's going to be lovely! ❤️",
      ];

  const commonArrays = `
    const noPhrases = ${JSON.stringify(noPhrases)};
    const hintPhrases = ${JSON.stringify(hintPhrases)};
  `;

  switch (mechanic) {
    case 'classic-grow':
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        let noClickCount = 0;
        let yesScale = 1;
        let noScale = 1;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function onNoClick(e) {
          if (e) e.preventDefault();
          noClickCount++;
          ctx.playPopSound(noClickCount);
          const idx = Math.min(noClickCount, noPhrases.length - 1);
          ctx.btnNo.querySelector('.btn-no-label').textContent = noPhrases[idx];
          ctx.subtextHint.textContent = hintPhrases[noClickCount % hintPhrases.length];
          ctx.subtextHint.style.color = 'var(--primary)';

          noScale = Math.max(0.42, 1 - noClickCount * 0.07);
          ctx.btnNo.style.setProperty('--no-scale', String(noScale));
          ctx.btnNo.style.transform = 'scale(' + noScale + ')';
          ctx.btnNo.style.opacity = String(Math.max(0.5, 1 - noClickCount * 0.04));

          ctx.btnNo.classList.remove('shaking');
          void ctx.btnNo.offsetWidth;
          ctx.btnNo.classList.add('shaking');

          yesScale = Math.min(1.95, 1 + noClickCount * 0.14);
          ctx.btnYes.style.transform = 'scale(' + yesScale + ')';
          ctx.spawnFloatingEmoji(e, ['🥺', '✨', '👀', '💭'][noClickCount % 4]);
        }

        function onNoHover() {
          if (noClickCount >= 3) {
            const rx = (Math.random() - 0.5) * 44;
            const ry = (Math.random() - 0.5) * 24;
            ctx.btnNo.style.transform = 'scale(' + noScale + ') translate(' + rx + 'px, ' + ry + 'px)';
          }
        }

        ctx.btnNo.addEventListener('click', onNoClick);
        ctx.btnNo.addEventListener('mouseenter', onNoHover);

        return {
          cleanup() {},
          reset() {
            noClickCount = 0;
            yesScale = 1;
            noScale = 1;
            ctx.btnYes.style.transform = '';
            ctx.btnNo.style.transform = '';
            ctx.btnNo.style.opacity = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;

    case 'runaway-dodge': {
      const dodgeTaunts = isFa
        ? [
            'عمراً بتونی بگیریم! 🏃‍♂️💨',
            'آخ نزدیک بود! 😜',
            'من کلیک‌به‌شو نیستم! 🙈',
            'برو سراغ دکمه «بله» قشنگم! 👈💖',
            'تلاش بی‌فایده‌ست، فراریم! 😂',
            'سرعتم از موس بیشتره! ⚡',
            'فقط «بله» واستاده منتظرت! ✨',
          ]
        : [
            "Can't catch me! 🏃‍♂️💨",
            'Whoa, too close! 😜',
            "I'm unclickable! 🙈",
            'Go click that lovely Yes! 👉💖',
            'Nice try, way too fast! 😂',
            'Faster than your cursor! ⚡',
            'Only YES is waiting for you! ✨',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const dodgeTaunts = ${JSON.stringify(dodgeTaunts)};
        let dodgeCount = 0;
        let isFloating = false;
        let active = true;
        let lastDodgeAt = 0;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function jumpAway(clientX, clientY, evt) {
          if (!active) return;
          const now = Date.now();
          if (now - lastDodgeAt < 110) return;
          lastDodgeAt = now;

          if (evt) {
            evt.preventDefault();
            evt.stopPropagation();
          }

          dodgeCount++;
          ctx.playPopSound(Math.min(dodgeCount, 8));

          const rect = ctx.btnNo.getBoundingClientRect();
          if (!isFloating) {
            isFloating = true;
            ctx.btnNo.style.position = 'fixed';
            ctx.btnNo.style.left = rect.left + 'px';
            ctx.btnNo.style.top = rect.top + 'px';
            ctx.btnNo.style.margin = '0';
            ctx.btnNo.style.zIndex = '60';
            ctx.btnNo.style.transition = 'left 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.25s ease';
          }

          const pad = 22;
          const maxW = Math.max(pad + 10, window.innerWidth - rect.width - pad);
          const maxH = Math.max(pad + 10, window.innerHeight - rect.height - pad);

          let nextX = pad + Math.random() * (maxW - pad);
          let nextY = pad + Math.random() * (maxH - pad);

          // Ensure new spot is far from pointer
          for (let tries = 0; tries < 8; tries++) {
            const candidateX = pad + Math.random() * (maxW - pad);
            const candidateY = pad + Math.random() * (maxH - pad);
            const dist = Math.hypot((candidateX + rect.width / 2) - (clientX || window.innerWidth / 2), (candidateY + rect.height / 2) - (clientY || window.innerHeight / 2));
            if (dist > 175) {
              nextX = candidateX;
              nextY = candidateY;
              break;
            }
          }

          const rot = ((Math.random() - 0.5) * 14).toFixed(1);
          ctx.btnNo.style.left = Math.round(nextX) + 'px';
          ctx.btnNo.style.top = Math.round(nextY) + 'px';
          ctx.btnNo.style.transform = 'rotate(' + rot + 'deg)';
          ctx.btnNo.querySelector('.btn-no-label').textContent = dodgeTaunts[(dodgeCount - 1) % dodgeTaunts.length];

          ctx.subtextHint.textContent = hintPhrases[dodgeCount % hintPhrases.length];
          ctx.subtextHint.style.color = 'var(--primary)';

          const yesScale = Math.min(1.38, 1 + dodgeCount * 0.045);
          ctx.btnYes.style.transform = 'scale(' + yesScale + ')';
          ctx.spawnFloatingEmoji({ clientX: rect.left + rect.width / 2, clientY: rect.top }, ['💨', '😜', '✨', '🏃‍♂️'][dodgeCount % 4]);
        }

        function onPointerMove(e) {
          if (!active) return;
          const rect = ctx.btnNo.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
          if (dist < 96) {
            jumpAway(e.clientX, e.clientY, null);
          }
        }

        window.addEventListener('pointermove', onPointerMove);
        ctx.btnNo.addEventListener('mouseenter', (e) => jumpAway(e.clientX, e.clientY, e));
        ctx.btnNo.addEventListener('touchstart', (e) => {
          const t = e.touches && e.touches[0];
          jumpAway(t ? t.clientX : 0, t ? t.clientY : 0, e);
        }, { passive: false });
        ctx.btnNo.addEventListener('click', (e) => jumpAway(e.clientX, e.clientY, e));
        ctx.btnNo.addEventListener('focus', () => {
          ctx.btnNo.blur();
          jumpAway(window.innerWidth / 2, window.innerHeight / 2, null);
        });

        return {
          cleanup() {
            active = false;
            ctx.btnNo.style.display = 'none';
          },
          reset() {
            active = true;
            isFloating = false;
            dodgeCount = 0;
            ctx.btnNo.style.display = '';
            ctx.btnNo.style.position = '';
            ctx.btnNo.style.left = '';
            ctx.btnNo.style.top = '';
            ctx.btnNo.style.margin = '';
            ctx.btnNo.style.zIndex = '';
            ctx.btnNo.style.transform = '';
            ctx.btnYes.style.transform = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'magic-flip-clones': {
      const flipLabels = isFa
        ? ['صبر کن... شک داری؟ 🪄', 'یه طلسم جادویی فعال شد! ✨', 'بله، صددرصد موافقم! 😍💖']
        : ['Wait... magic loading? 🪄', 'Love spell activated! ✨', '100% YES, Count me in! 😍💖'];
      const miniYesLabels = isFa
        ? ['بله! 💖', 'حتماً! ✨', 'با کمال میل 🥰', 'آره قشنگم 🌸', 'بزن بریم! 🎉']
        : ['Yes! 💖', 'Count me in! ✨', 'Absolutely 🥰', 'Of course 🌸', "Let's go! 🎉"];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const flipLabels = ${JSON.stringify(flipLabels)};
        const miniYesLabels = ${JSON.stringify(miniYesLabels)};
        let step = 0;
        let transformedToYes = false;
        const spawnedClones = [];
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function spawnCloneButton() {
          const clone = document.createElement('button');
          clone.type = 'button';
          clone.className = 'btn-yes-clone';
          clone.innerHTML = miniYesLabels[spawnedClones.length % miniYesLabels.length];
          const cardRect = ctx.buttonArea.getBoundingClientRect();
          clone.style.position = 'fixed';
          const pad = 28;
          const rx = Math.max(pad, Math.min(window.innerWidth - 150, cardRect.left + (Math.random() - 0.35) * 260));
          const ry = Math.max(pad, Math.min(window.innerHeight - 70, cardRect.top + (Math.random() - 0.5) * 200));
          clone.style.left = Math.round(rx) + 'px';
          clone.style.top = Math.round(ry) + 'px';
          clone.style.zIndex = '55';
          clone.addEventListener('click', () => ctx.onYesSelected());
          document.body.appendChild(clone);
          spawnedClones.push(clone);
        }

        function triggerMagic(e) {
          if (transformedToYes) {
            ctx.onYesSelected();
            return;
          }
          if (e) e.preventDefault();
          step++;
          ctx.playPopSound(step + 2);
          spawnCloneButton();
          spawnCloneButton();

          ctx.btnNo.style.transition = 'transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.4s ease, color 0.4s ease';
          ctx.btnNo.style.transform = 'perspective(500px) rotateY(' + (step * 180) + 'deg)';

          if (step >= 3) {
            transformedToYes = true;
            ctx.btnNo.style.transform = 'perspective(500px) rotateY(360deg) scale(1.06)';
            ctx.btnNo.style.background = 'var(--primary-gradient)';
            ctx.btnNo.style.color = '#ffffff';
            ctx.btnNo.style.borderColor = 'transparent';
            ctx.btnNo.style.boxShadow = '0 10px 25px rgba(0,0,0,0.18)';
            ctx.btnNo.querySelector('.btn-no-label').textContent = flipLabels[2];
            ctx.subtextHint.textContent = ${JSON.stringify(
              isFa
                ? 'شعبده کامل شد! الان هر دو دکمه یعنی «بله»! 😍✨'
                : 'Magic complete! Now every button means YES! 😍✨'
            )};
            ctx.subtextHint.style.color = 'var(--primary)';
          } else {
            ctx.btnNo.querySelector('.btn-no-label').textContent = flipLabels[step - 1];
            ctx.subtextHint.textContent = hintPhrases[step % hintPhrases.length];
            ctx.subtextHint.style.color = 'var(--primary)';
          }
          ctx.spawnFloatingEmoji(e, '🪄');
        }

        ctx.btnNo.addEventListener('click', triggerMagic);
        ctx.btnNo.addEventListener('mouseenter', (e) => {
          if (!transformedToYes && step < 2) triggerMagic(e);
        });

        return {
          cleanup() {
            while (spawnedClones.length) {
              const el = spawnedClones.pop();
              if (el && el.parentNode) el.parentNode.removeChild(el);
            }
          },
          reset() {
            this.cleanup();
            step = 0;
            transformedToYes = false;
            ctx.btnNo.style.transform = '';
            ctx.btnNo.style.background = '';
            ctx.btnNo.style.color = '';
            ctx.btnNo.style.borderColor = '';
            ctx.btnNo.style.boxShadow = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'broken-hinge-parachute': {
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        let stage = 0;
        let escaped = false;
        let vacationNote = null;
        let parachuteEl = null;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function handleAttempt(e) {
          if (escaped) return;
          if (e) {
            e.preventDefault();
            e.stopPropagation();
          }
          stage++;
          ctx.playPopSound(stage + 1);

          if (stage === 1) {
            // Stage 1: Swap positions playfully!
            ctx.buttonArea.style.flexDirection = ctx.buttonArea.style.flexDirection === 'row-reverse' ? 'row' : 'row-reverse';
            ctx.btnNo.querySelector('.btn-no-label').textContent = ${JSON.stringify(
              isFa ? 'ای وای جاهامون عوض شد! 🤭' : 'Oops, we swapped spots! 🤭'
            )};
            ctx.subtextHint.textContent = ${JSON.stringify(
              isFa ? 'دیدی چی شد؟ جای دکمه‌ها عوض شد! 😉' : 'Wait a second, did those buttons just swap?! 😉'
            )};
            ctx.subtextHint.style.color = 'var(--primary)';
            ctx.spawnFloatingEmoji(e, '🔄');
          } else if (stage === 2) {
            // Stage 2: Loose bolt - dangles crookedly!
            ctx.btnNo.style.transformOrigin = 'top left';
            ctx.btnNo.style.transition = 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)';
            ctx.btnNo.style.transform = 'rotate(26deg) translateY(10px)';
            ctx.btnNo.querySelector('.btn-no-label').textContent = ${JSON.stringify(
              isFa ? 'آخ پیچم شل شد دست نزن! 🔩😱' : 'Whoa, my hinge broke! 🔩😱'
            )};
            ctx.subtextHint.textContent = ${JSON.stringify(
              isFa ? 'مواظب باش پیچ دکمه «نه» در رفت، الان می‌افته! 😂' : 'Careful! The No button hinge just snapped! 😂'
            )};
            ctx.spawnFloatingEmoji(e, '🔩');
          } else {
            // Stage 3: Parachute escape!
            escaped = true;
            const rect = ctx.btnNo.getBoundingClientRect();
            parachuteEl = document.createElement('div');
            parachuteEl.style.position = 'fixed';
            parachuteEl.style.left = rect.left + 'px';
            parachuteEl.style.top = (rect.top - 34) + 'px';
            parachuteEl.style.zIndex = '70';
            parachuteEl.style.pointerEvents = 'none';
            parachuteEl.style.display = 'flex';
            parachuteEl.style.flexDirection = 'column';
            parachuteEl.style.alignItems = 'center';
            parachuteEl.style.transition = 'transform 3.4s cubic-bezier(0.25, 0.8, 0.4, 1), opacity 3.2s ease';
            parachuteEl.innerHTML = '<div style="font-size:2.1rem;line-height:1;margin-bottom:-4px;">🪂</div><div class="parachute-pill">' + ${JSON.stringify(
              isFa ? 'خداحافظ! رفتم مرخصی 👋' : 'Bye! Off on vacation 👋'
            )} + '</div>';
            document.body.appendChild(parachuteEl);

            ctx.btnNo.style.display = 'none';

            vacationNote = document.createElement('div');
            vacationNote.className = 'vacation-badge';
            vacationNote.textContent = ${JSON.stringify(
              isFa
                ? '🪂 گزینه «نه» با چتر نجات رفت مرخصی!'
                : '🪂 "No" parachuted away on vacation!'
            )};
            ctx.buttonArea.appendChild(vacationNote);
            ctx.btnYes.style.transform = 'scale(1.18)';
            ctx.subtextHint.textContent = ${JSON.stringify(
              isFa
                ? 'خب دیگه فقط دکمه قشنگ «بله» مونده! 😍💖'
                : 'Looks like only the glowing YES button remains! 😍💖'
            )};

            requestAnimationFrame(() => {
              if (parachuteEl) {
                parachuteEl.style.transform = 'translate(65px, ' + (window.innerHeight + 120) + 'px) rotate(12deg)';
                parachuteEl.style.opacity = '0';
              }
            });
          }
        }

        ctx.btnNo.addEventListener('click', handleAttempt);
        ctx.btnNo.addEventListener('mouseenter', (e) => {
          if (stage >= 1 && !escaped) handleAttempt(e);
        });

        return {
          cleanup() {
            if (parachuteEl && parachuteEl.parentNode) parachuteEl.parentNode.removeChild(parachuteEl);
            if (vacationNote && vacationNote.parentNode) vacationNote.parentNode.removeChild(vacationNote);
          },
          reset() {
            this.cleanup();
            parachuteEl = null;
            vacationNote = null;
            stage = 0;
            escaped = false;
            ctx.buttonArea.style.flexDirection = '';
            ctx.btnNo.style.display = '';
            ctx.btnNo.style.transformOrigin = '';
            ctx.btnNo.style.transform = '';
            ctx.btnYes.style.transform = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }
  }
}
