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
    titleFa: 'بزرگ‌شونده کلاسیک',
    badgeFa: 'کلاسیک محبوب',
    descriptionFa:
      'با هر بار زدن روی «نه»، دکمه نه کوچک‌تر و لرزان می‌شود و دکمه «بله» بزرگ‌تر و درخشان‌تر می‌شود.',
    emoji: '💗',
  },
  {
    id: 'runaway-dodge',
    titleFa: 'فرار از موس',
    badgeFa: 'پیشنهاد ویژه',
    descriptionFa:
      'وقتی موس یا انگشت به دکمه «نه» نزدیک می‌شود، نرم فرار می‌کند و نمی‌گذارد رویش کلیک شود!',
    emoji: '🏃‍♂️',
  },
  {
    id: 'magic-flip-clones',
    titleFa: 'چرخش سه‌بعدی و دکمه‌های «بله»',
    badgeFa: 'بازیگوشانه',
    descriptionFa:
      'با نزدیک شدن به «نه»، دکمه‌های کوچک «بله 💖» دور کارت ظاهر می‌شوند و در نهایت خود «نه» با چرخش سه‌بعدی به «بله صددرصد!» تبدیل می‌شود!',
    emoji: '🪄',
  },
  {
    id: 'broken-hinge-parachute',
    titleFa: 'لولای شکسته و چتر نجات',
    badgeFa: 'نمایشی',
    descriptionFa:
      'بار اول جای دکمه‌ها عوض می‌شود، بار دوم پیچ دکمه «نه» شل و کج می‌شود و بار سوم با چتر نجات 🪂 از صفحه خارج می‌شود!',
    emoji: '🪂',
  },
  {
    id: 'ice-melt',
    titleFa: 'آب‌شدن یخ',
    badgeFa: 'باحال',
    descriptionFa:
      'دکمه «نه» یخ می‌زند؛ با هر کلیک ترک می‌خورد، آب می‌شود و بالاخره به یک قطره آب تبدیل می‌شود!',
    emoji: '🧊',
  },
  {
    id: 'magnet-pull',
    titleFa: 'آهنربای «بله»',
    badgeFa: 'جذاب',
    descriptionFa:
      'دکمه «نه» کم‌کم به سمت دکمه «بله» کشیده و جذب می‌شود؛ انگار «بله» یه آهنربای واقعیه!',
    emoji: '🧲',
  },
  {
    id: 'countdown-fate',
    titleFa: 'شمارش معکوس سرنوشت',
    badgeFa: 'هیجانی',
    descriptionFa:
      'با هر کلیک روی «نه» شمارش معکوس شروع می‌شود: ۳، ۲، ۱... و بعد خود «نه» هم به «بله» تبدیل می‌شود!',
    emoji: '⏳',
  },
  {
    id: 'balloon-pop',
    titleFa: 'پرواز با بادکنک',
    badgeFa: 'نمایشی',
    descriptionFa:
      'دکمه «نه» به یه بادکنک بسته می‌شود؛ با هر کلیک بالاتر می‌رود تا بالاخره بترکد و محو شود!',
    emoji: '🎈',
  },
  {
    id: 'spin-orbit',
    titleFa: 'چرخش دور «بله»',
    badgeFa: 'سرم گیج‌کن',
    descriptionFa:
      'دکمه «نه» دور دکمه «بله» می‌چرخد، گیج می‌شود و آخر سر روی «بله» فرود می‌آید و محو می‌شود!',
    emoji: '🌪️',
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

    case 'ice-melt': {
      const meltLabels = isFa
        ? ['یخ زدم! 🥶', 'دارم ترک می‌خورم! 🧊', 'دارم آب می‌شم... 💧', 'آب شدم! 💦']
        : ['I am frozen! 🥶', 'I am cracking! 🧊', 'I am melting... 💧', 'I melted! 💦'];
      const meltTips = isFa
        ? [
            'ای وای، دکمه «نه» یخ زد! یه کلیک دیگه بزن تا آب بشه... 🧊',
            'ترک خورد! داری به «بله» نزدیک‌تر می‌شی 😉',
            'داره آب می‌شه... فقط «بله» مونده! 💧',
            'دکمه «نه» آب شد! دیگه فقط «بله» مونده 💖',
          ]
        : [
            'Oh no, the No button froze! Click again to melt it... 🧊',
            'It is cracking! You are getting closer to YES 😉',
            'It is melting away... only YES remains! 💧',
            'The No button melted away! Only YES is left 💖',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const meltLabels = ${JSON.stringify(meltLabels)};
        const meltTips = ${JSON.stringify(meltTips)};
        let stage = 0;
        let active = true;
        let puddle = null;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function melt(e) {
          if (!active || stage >= 4) return;
          if (e) e.preventDefault();
          stage++;
          ctx.playPopSound(stage + 1);
          ctx.btnNo.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease, filter 0.4s ease, border-radius 0.45s ease, background 0.35s ease, color 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease';
          ctx.btnNo.style.background = 'linear-gradient(135deg, rgba(224,242,254,0.96), rgba(125,211,252,0.82))';
          ctx.btnNo.style.color = '#0c4a6e';
          ctx.btnNo.style.borderColor = '#7dd3fc';
          ctx.btnNo.style.boxShadow = '0 8px 22px rgba(14,165,233,0.28)';
          ctx.btnNo.querySelector('.btn-no-label').textContent = meltLabels[stage - 1];
          ctx.spawnFloatingEmoji(e, ['❄️', '💧', '🧊', '💦'][stage % 4]);
          if (stage === 1) {
            ctx.btnNo.style.transform = 'rotate(-3deg) scale(0.96)';
          } else if (stage === 2) {
            ctx.btnNo.style.transform = 'rotate(4deg) scale(0.86) skewX(-5deg)';
            ctx.btnNo.style.borderRadius = '22px 14px 24px 12px';
          } else if (stage === 3) {
            ctx.btnNo.style.transform = 'rotate(-6deg) scale(0.68) translateY(8px)';
            ctx.btnNo.style.opacity = '0.65';
            ctx.btnNo.style.filter = 'blur(0.6px)';
            ctx.btnNo.style.borderRadius = '45% 55% 50% 50%';
          } else {
            ctx.btnNo.style.transform = 'scale(0.15) rotate(12deg) translateY(22px)';
            ctx.btnNo.style.opacity = '0';
            ctx.btnNo.style.pointerEvents = 'none';
            puddle = document.createElement('div');
            puddle.textContent = IS_FA ? '💧 آب شد!' : '💧 Melted!';
            puddle.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;padding:8px 14px;border-radius:999px;background:rgba(125,211,252,0.25);color:var(--text-muted);font-size:0.82rem;font-weight:700;';
            ctx.buttonArea.appendChild(puddle);
            ctx.btnYes.style.transform = 'scale(1.22)';
          }
          ctx.subtextHint.textContent = meltTips[stage - 1];
          ctx.subtextHint.style.color = 'var(--primary)';
        }

        ctx.btnNo.addEventListener('click', melt);

        return {
          cleanup() {
            active = false;
            if (puddle && puddle.parentNode) puddle.parentNode.removeChild(puddle);
          },
          reset() {
            active = true;
            stage = 0;
            if (puddle && puddle.parentNode) puddle.parentNode.removeChild(puddle);
            puddle = null;
            ctx.btnNo.removeAttribute('style');
            ctx.btnYes.style.transform = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'magnet-pull': {
      const magnetLabels = isFa
        ? ['یه چیزی داره می‌کشم! 🧲', 'نزدیک‌تر شدم! 💫', 'چسبیدم به «بله»! 😅', 'جذب شدم! 💖']
        : ['Something is pulling me! 🧲', 'Getting closer! 💫', 'Stuck to YES! 😅', 'Absorbed! 💖'];
      const magnetTips = isFa
        ? [
            'دکمه «نه» یه چیزی رو حس می‌کنه... 🧲',
            'داره کشیده می‌شه سمت «بله»! 💫',
            'نزدیک بود! یه قدم دیگه... 😅',
            'دکمه «نه» کامل جذب «بله» شد! 🧲💖',
          ]
        : [
            'The No button feels a pull... 🧲',
            'It is being pulled toward YES! 💫',
            'So close! One more step... 😅',
            'The No button got absorbed by YES! 🧲💖',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const magnetLabels = ${JSON.stringify(magnetLabels)};
        const magnetTips = ${JSON.stringify(magnetTips)};
        let step = 0;
        let active = true;
        let fixed = false;
        let lastAt = 0;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function pull(e) {
          if (!active || step >= 4) return;
          const now = Date.now();
          if (now - lastAt < 260) return;
          lastAt = now;
          if (e) e.preventDefault();
          if (!fixed) {
            fixed = true;
            const r0 = ctx.btnNo.getBoundingClientRect();
            ctx.btnNo.style.position = 'fixed';
            ctx.btnNo.style.left = r0.left + 'px';
            ctx.btnNo.style.top = r0.top + 'px';
            ctx.btnNo.style.margin = '0';
            ctx.btnNo.style.zIndex = '60';
            ctx.btnNo.style.transition = 'left 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.5s ease, opacity 0.35s ease';
            void ctx.btnNo.offsetWidth;
          }
          const noRect = ctx.btnNo.getBoundingClientRect();
          const yesRect = ctx.btnYes.getBoundingClientRect();
          step++;
          ctx.playPopSound(step + 2);
          const noCx = noRect.left + noRect.width / 2;
          const noCy = noRect.top + noRect.height / 2;
          const yesCx = yesRect.left + yesRect.width / 2;
          const yesCy = yesRect.top + yesRect.height / 2;
          const frac = step >= 4 ? 1 : step * 0.27;
          const wobble = step >= 4 ? 0 : (Math.random() - 0.5) * 22;
          const targetCx = noCx + (yesCx - noCx) * frac + wobble;
          const targetCy = noCy + (yesCy - noCy) * frac + wobble;
          ctx.btnNo.style.left = Math.round(targetCx - noRect.width / 2) + 'px';
          ctx.btnNo.style.top = Math.round(targetCy - noRect.height / 2) + 'px';
          ctx.btnNo.style.transform = 'rotate(' + ((step % 2 ? 1 : -1) * step * 5) + 'deg) scale(' + Math.max(0.55, 1 - step * 0.09) + ')';
          ctx.btnNo.querySelector('.btn-no-label').textContent = magnetLabels[step - 1];
          ctx.subtextHint.textContent = magnetTips[step - 1];
          ctx.subtextHint.style.color = 'var(--primary)';
          ctx.spawnFloatingEmoji(e, step % 2 ? '🧲' : '💖');
          if (step >= 4) {
            ctx.btnNo.style.transform = 'scale(0.1) rotate(40deg)';
            ctx.btnNo.style.opacity = '0';
            ctx.btnNo.style.pointerEvents = 'none';
            ctx.btnYes.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)';
            ctx.btnYes.style.transform = 'scale(1.25)';
          }
        }

        ctx.btnNo.addEventListener('click', pull);
        ctx.btnNo.addEventListener('mouseenter', pull);

        return {
          cleanup() {
            active = false;
          },
          reset() {
            active = true;
            step = 0;
            fixed = false;
            lastAt = 0;
            ctx.btnNo.removeAttribute('style');
            ctx.btnYes.style.transform = '';
            ctx.btnYes.style.transition = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'countdown-fate': {
      const countdownLabels = isFa
        ? ['۳... ⏳', '۲... ⏳', '۱... ⏳', 'بله! 😅']
        : ['3... ⏳', '2... ⏳', '1... ⏳', 'YES! 😅'];
      const countdownTips = isFa
        ? [
            'عجله نکن... ۳ ثانیه وقت داری! 😉',
            '۲ ثانیه مونده تا تصمیم سرنوشت‌ساز! ⏳',
            '۱ ثانیه! آخرین فرصت «نه» گفتن! 😅',
            'وقت تمام! انگار سرنوشت گفته «بله»! 😍',
          ]
        : [
            'Wait for it... 3 seconds to decide! 😉',
            '2 seconds left for the big decision! ⏳',
            '1 second! Last chance to say no! 😅',
            'Time is up! Destiny says YES! 😍',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const countdownLabels = ${JSON.stringify(countdownLabels)};
        const countdownTips = ${JSON.stringify(countdownTips)};
        let step = 0;
        let transformed = false;
        let active = true;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function onCountdown(e) {
          if (!active) return;
          if (transformed) {
            ctx.onYesSelected();
            return;
          }
          if (e) e.preventDefault();
          step++;
          ctx.playPopSound(step + 1);
          const label = ctx.btnNo.querySelector('.btn-no-label');
          if (step <= 3) {
            label.textContent = countdownLabels[step - 1];
            ctx.btnNo.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.3s ease, color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease';
            ctx.btnNo.style.transform = 'scale(' + (1 + step * 0.12) + ') rotate(' + (step % 2 ? -4 : 4) + 'deg)';
            ctx.btnNo.style.boxShadow = '0 0 0 ' + (step * 5) + 'px rgba(89, 9, 7, 0.10)';
            ctx.spawnFloatingEmoji(e, ['3️⃣', '2️⃣', '1️⃣'][step - 1]);
          } else {
            transformed = true;
            label.textContent = countdownLabels[3];
            ctx.btnNo.style.transform = 'scale(1.05) rotate(0deg)';
            ctx.btnNo.style.background = 'var(--primary-gradient)';
            ctx.btnNo.style.color = '#ffffff';
            ctx.btnNo.style.borderColor = 'transparent';
            ctx.btnNo.style.boxShadow = '0 10px 25px rgba(0,0,0,0.18)';
            ctx.btnYes.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
            ctx.btnYes.style.transform = 'scale(1.16)';
            ctx.spawnFloatingEmoji(e, '💖');
          }
          ctx.subtextHint.textContent = countdownTips[Math.min(step, 4) - 1];
          ctx.subtextHint.style.color = 'var(--primary)';
        }

        ctx.btnNo.addEventListener('click', onCountdown);

        return {
          cleanup() {
            active = false;
          },
          reset() {
            active = true;
            step = 0;
            transformed = false;
            ctx.btnNo.removeAttribute('style');
            ctx.btnYes.style.transform = '';
            ctx.btnYes.style.transition = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'balloon-pop': {
      const balloonLabels = isFa
        ? ['دارم سبک می‌شم! 🎈', 'بالاتر می‌رم! ☁️', 'ترکید! 💥']
        : ['I feel lighter! 🎈', 'Going up! ☁️', 'POP! 💥'];
      const balloonTips = isFa
        ? [
            'دکمه «نه» با بادکنک داره می‌ره بالا! 🎈',
            'داره از صفحه خارج می‌شه... یه کلیک دیگه! ☁️',
            'بادکنک ترکید! فقط دکمه «بله» واستاده 💖',
          ]
        : [
            'The No button is floating away with a balloon! 🎈',
            'It is drifting off screen... one more click! ☁️',
            'Pop! Only the YES button is left 💖',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const balloonLabels = ${JSON.stringify(balloonLabels)};
        const balloonTips = ${JSON.stringify(balloonTips)};
        let stage = 0;
        let active = true;
        let balloonEl = null;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function attachBalloon() {
          const rect = ctx.btnNo.getBoundingClientRect();
          ctx.btnNo.style.position = 'fixed';
          ctx.btnNo.style.left = rect.left + 'px';
          ctx.btnNo.style.top = rect.top + 'px';
          ctx.btnNo.style.margin = '0';
          ctx.btnNo.style.zIndex = '60';
          ctx.btnNo.style.transition = 'left 0.65s cubic-bezier(0.34, 1.4, 0.64, 1), top 0.65s cubic-bezier(0.34, 1.4, 0.64, 1), transform 0.65s ease, opacity 0.35s ease';
          balloonEl = document.createElement('div');
          balloonEl.textContent = '🎈';
          balloonEl.style.cssText = 'position:fixed;z-index:59;font-size:2rem;line-height:1;pointer-events:none;transition:left 0.65s cubic-bezier(0.34, 1.4, 0.64, 1), top 0.65s cubic-bezier(0.34, 1.4, 0.64, 1), transform 0.4s ease, opacity 0.3s ease;';
          balloonEl.style.left = (rect.left + rect.width / 2 - 16) + 'px';
          balloonEl.style.top = (rect.top - 46) + 'px';
          document.body.appendChild(balloonEl);
          void ctx.btnNo.offsetWidth;
        }

        function fly(e) {
          if (!active || stage >= 3) return;
          if (e) e.preventDefault();
          if (!balloonEl) attachBalloon();
          stage++;
          ctx.playPopSound(stage + 1);
          const rect = ctx.btnNo.getBoundingClientRect();
          const curLeft = parseFloat(ctx.btnNo.style.left) || rect.left;
          const curTop = parseFloat(ctx.btnNo.style.top) || rect.top;
          if (stage < 3) {
            const dx = stage === 1 ? 55 : -75;
            const nx = Math.max(12, Math.min(window.innerWidth - rect.width - 12, curLeft + dx));
            const ny = Math.max(12, curTop - 95);
            ctx.btnNo.style.left = nx + 'px';
            ctx.btnNo.style.top = ny + 'px';
            ctx.btnNo.style.transform = 'rotate(' + (stage === 1 ? 8 : -9) + 'deg) scale(' + (0.98 - stage * 0.05) + ')';
            if (balloonEl) {
              balloonEl.style.left = (nx + rect.width / 2 - 16) + 'px';
              balloonEl.style.top = (ny - 46) + 'px';
              balloonEl.style.transform = 'rotate(' + (stage === 1 ? -8 : 9) + 'deg)';
            }
            ctx.spawnFloatingEmoji(e, '🎈');
          } else {
            ctx.btnNo.querySelector('.btn-no-label').textContent = balloonLabels[2];
            ctx.btnNo.style.transform = 'scale(0.2) rotate(20deg)';
            ctx.btnNo.style.opacity = '0';
            ctx.btnNo.style.pointerEvents = 'none';
            if (balloonEl) {
              balloonEl.style.opacity = '0';
              balloonEl.style.transform = 'scale(1.8)';
            }
            ctx.btnYes.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)';
            ctx.btnYes.style.transform = 'scale(1.24)';
            ctx.spawnFloatingEmoji(e, '💥');
          }
          ctx.btnNo.querySelector('.btn-no-label').textContent = balloonLabels[Math.min(stage - 1, 2)];
          ctx.subtextHint.textContent = balloonTips[stage - 1];
          ctx.subtextHint.style.color = 'var(--primary)';
        }

        ctx.btnNo.addEventListener('click', fly);

        return {
          cleanup() {
            active = false;
            if (balloonEl && balloonEl.parentNode) balloonEl.parentNode.removeChild(balloonEl);
            balloonEl = null;
          },
          reset() {
            active = true;
            stage = 0;
            if (balloonEl && balloonEl.parentNode) balloonEl.parentNode.removeChild(balloonEl);
            balloonEl = null;
            ctx.btnNo.removeAttribute('style');
            ctx.btnYes.style.transform = '';
            ctx.btnYes.style.transition = '';
            ctx.btnNo.querySelector('.btn-no-label').textContent = initialNoText;
            ctx.subtextHint.textContent = hintPhrases[0];
            ctx.subtextHint.style.color = '';
          }
        };
      }
      `;
    }

    case 'spin-orbit': {
      const orbitLabels = isFa
        ? ['دارم دور «بله» می‌چرخم! 🌪️', 'سرم گیج رفت! 😵‍💫', 'رسیدم به «بله»! 💫']
        : ['Spinning around YES! 🌪️', 'I feel dizzy! 😵‍💫', 'Landed on YES! 💫'];
      const orbitTips = isFa
        ? [
            'دکمه «نه» داره دور «بله» می‌چرخه! 🌪️',
            'سرم گیج رفت... یه چرخش دیگه! 😵‍💫',
            'دکمه «نه» روی «بله» فرود آمد و محو شد! 💫',
          ]
        : [
            'The No button is spinning around YES! 🌪️',
            'Feeling dizzy... one more spin! 😵‍💫',
            'The No button landed on YES and vanished! 💫',
          ];
      return `
      function initMechanic(ctx) {
        ${commonArrays}
        const orbitLabels = ${JSON.stringify(orbitLabels)};
        const orbitTips = ${JSON.stringify(orbitTips)};
        let stage = 0;
        let active = true;
        let fixed = false;
        let angle = 0;
        const initialNoText = ctx.btnNo.querySelector('.btn-no-label').textContent;

        function orbit(e) {
          if (!active || stage >= 3) return;
          if (e) e.preventDefault();
          const rect = ctx.btnNo.getBoundingClientRect();
          const yesRect = ctx.btnYes.getBoundingClientRect();
          const noCx = rect.left + rect.width / 2;
          const noCy = rect.top + rect.height / 2;
          const yesCx = yesRect.left + yesRect.width / 2;
          const yesCy = yesRect.top + yesRect.height / 2;
          if (!fixed) {
            fixed = true;
            ctx.btnNo.style.position = 'fixed';
            ctx.btnNo.style.left = rect.left + 'px';
            ctx.btnNo.style.top = rect.top + 'px';
            ctx.btnNo.style.margin = '0';
            ctx.btnNo.style.zIndex = '60';
            ctx.btnNo.style.transition = 'left 0.6s cubic-bezier(0.34, 1.2, 0.64, 1), top 0.6s cubic-bezier(0.34, 1.2, 0.64, 1), transform 0.6s ease, opacity 0.3s ease';
            angle = Math.atan2(noCy - yesCy, noCx - yesCx);
            void ctx.btnNo.offsetWidth;
          }
          stage++;
          ctx.playPopSound(stage + 2);
          if (stage < 3) {
            angle += (Math.PI * 2) / 3;
            const radius = Math.max(105, Math.min(175, Math.min(window.innerWidth, window.innerHeight) * 0.27));
            const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
            const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
            const nextCx = yesCx + Math.cos(angle) * radius;
            const nextCy = yesCy + Math.sin(angle) * radius;
            const nextLeft = Math.max(8, Math.min(maxLeft, nextCx - rect.width / 2));
            const nextTop = Math.max(8, Math.min(maxTop, nextCy - rect.height / 2));
            ctx.btnNo.style.left = Math.round(nextLeft) + 'px';
            ctx.btnNo.style.top = Math.round(nextTop) + 'px';
            ctx.btnNo.style.transform = 'rotate(' + (stage * 360) + 'deg) scale(0.9)';
            ctx.spawnFloatingEmoji(e, stage === 1 ? '🌪️' : '😵‍💫');
          } else {
            ctx.btnNo.querySelector('.btn-no-label').textContent = orbitLabels[2];
            ctx.btnNo.style.transition = 'left 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.45s ease, opacity 0.35s ease';
            ctx.btnNo.style.left = Math.round(yesCx - rect.width / 2) + 'px';
            ctx.btnNo.style.top = Math.round(yesCy - rect.height / 2) + 'px';
            ctx.btnNo.style.transform = 'rotate(1080deg) scale(0.1)';
            ctx.btnNo.style.opacity = '0';
            ctx.btnNo.style.pointerEvents = 'none';
            ctx.btnYes.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)';
            ctx.btnYes.style.transform = 'scale(1.25)';
            ctx.spawnFloatingEmoji(e, '💫');
          }
          ctx.btnNo.querySelector('.btn-no-label').textContent = orbitLabels[stage - 1];
          ctx.subtextHint.textContent = orbitTips[stage - 1];
          ctx.subtextHint.style.color = 'var(--primary)';
        }

        ctx.btnNo.addEventListener('click', orbit);

        return {
          cleanup() {
            active = false;
          },
          reset() {
            active = true;
            stage = 0;
            fixed = false;
            angle = 0;
            ctx.btnNo.removeAttribute('style');
            ctx.btnYes.style.transform = '';
            ctx.btnYes.style.transition = '';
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
