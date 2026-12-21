const APP_SESSION_KEY = 'cipr_app_session';

const APP_LOGIN_STATE = {
  lang: 'ru',
  theme: 'dark',
  accent: 'lime',
  mode: 'password'
};

const IOS_KB_STATE = {
  activeInput: null,
  layout: 'en', // 'en' | 'ru' | 'symbols'
  shift: false,
  scrollTimer: 0
};

const IOS_KB_LAYOUTS = {
  en: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['SHIFT', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'DEL']
  ],
  ru: [
    ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х'],
    ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'э'],
    ['SHIFT', 'я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю', 'DEL']
  ],
  symbols: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
    ['#+=', '.', ',', '?', '!', "'", '_', '#', 'DEL']
  ]
};

const APP_LOGIN_I18N = {
  ru: {
    brandSub: 'Приложение участника',
    accessBadge: 'КАБИНЕТ УЧАСТНИКА • МСК (UTC+3)',
    title: 'Вход в приложение ЦИПР',
    subtitle: 'Авторизация участников конференции ЦИПР 2027 для доступа к QR-бейджу, программе и бирже контактов',
    tabPass: 'Логин и пароль',
    tabCode: 'Код на почту',
    emailLabel: 'Электронная почта',
    passLabel: 'Пароль',
    codeLabel: 'Одноразовый код из письма (6 цифр)',
    sendCode: 'Отправить код',
    codeSent: 'Код отправлен',
    submitBtn: 'Войти',
    backLink: '← Вернуться на сайт ЦИПР',
    kbDone: 'Готово',
    kbSpace: 'пробел',
    kbReturn: 'Ввод',
    errEmptyEmail: 'Введите электронную почту',
    errEmptyPass: 'Введите пароль',
    errCode: 'Введите 6-значный код из письма (123456)'
  },
  en: {
    brandSub: 'Participant App',
    accessBadge: 'PARTICIPANT ACCOUNT • MSK (UTC+3)',
    title: 'Sign In to CIPR App',
    subtitle: 'Authorization for CIPR 2027 participants to access QR badge, schedule, and networking',
    tabPass: 'Login & Password',
    tabCode: 'Email Code',
    emailLabel: 'Email Address',
    passLabel: 'Password',
    codeLabel: 'One-Time Email Code (6 digits)',
    sendCode: 'Send Code',
    codeSent: 'Code Sent',
    submitBtn: 'Sign In',
    backLink: '← Back to CIPR Portal',
    kbDone: 'Done',
    kbSpace: 'space',
    kbReturn: 'Return',
    errEmptyEmail: 'Enter your email address',
    errEmptyPass: 'Enter your password',
    errCode: 'Enter 6-digit code from email (123456)'
  },
  zh: {
    brandSub: '参会者应用',
    accessBadge: '参会者个人中心 • 莫斯科时间 (UTC+3)',
    title: '登录 CIPR 参会者应用',
    subtitle: 'CIPR 2027 参会者登录以获取电子二维码胸牌、会议日程与商务人脉交换服务',
    tabPass: '账号与密码',
    tabCode: '邮箱验证码',
    emailLabel: '电子邮箱',
    passLabel: '密码',
    codeLabel: '邮件一次性验证码（6位数字）',
    sendCode: '发送验证码',
    codeSent: '已发送',
    submitBtn: '登录',
    backLink: '← 返回 CIPR 门户网站',
    kbDone: '完成',
    kbSpace: '空格',
    kbReturn: '确认',
    errEmptyEmail: '请输入电子邮箱',
    errEmptyPass: '请输入密码',
    errCode: '请输入6位邮件验证码 (123456)'
  }
};

function renderIosKeyboardRows() {
  const row1 = document.getElementById('iosKbRow1');
  const row2 = document.getElementById('iosKbRow2');
  const row3 = document.getElementById('iosKbRow3');
  if (!row1 || !row2 || !row3) return;

  const matrix = IOS_KB_LAYOUTS[IOS_KB_STATE.layout] || IOS_KB_LAYOUTS.en;
  const rows = [row1, row2, row3];

  rows.forEach((rowEl, rIdx) => {
    rowEl.innerHTML = '';
    const keys = matrix[rIdx] || [];
    keys.forEach(rawKey => {
      const btn = document.createElement('button');
      btn.type = 'button';

      if (rawKey === 'SHIFT') {
        btn.className = 'ios-key ios-key-fn' + (IOS_KB_STATE.shift ? ' active' : '');
        btn.textContent = '⇧';
        btn.setAttribute('aria-label', 'Shift');
        btn.addEventListener('click', e => {
          e.preventDefault();
          IOS_KB_STATE.shift = !IOS_KB_STATE.shift;
          renderIosKeyboardRows();
        });
      } else if (rawKey === 'DEL') {
        btn.className = 'ios-key ios-key-fn';
        btn.textContent = '⌫';
        btn.setAttribute('aria-label', 'Backspace');
        btn.addEventListener('click', e => {
          e.preventDefault();
          handleIosBackspace();
        });
      } else if (rawKey === '#+=') {
        btn.className = 'ios-key ios-key-fn';
        btn.textContent = '#+=';
        btn.addEventListener('click', e => {
          e.preventDefault();
          IOS_KB_STATE.layout = 'en';
          renderIosKeyboardRows();
        });
      } else {
        const displayChar = (IOS_KB_STATE.layout !== 'symbols' && IOS_KB_STATE.shift)
          ? rawKey.toUpperCase()
          : rawKey;
        btn.className = 'ios-key';
        btn.textContent = displayChar;
        btn.addEventListener('click', e => {
          e.preventDefault();
          handleIosKeyPress(displayChar);
          if (IOS_KB_STATE.shift) {
            IOS_KB_STATE.shift = false;
            renderIosKeyboardRows();
          }
        });
      }

      rowEl.appendChild(btn);
    });
  });

  const modeBtn = document.getElementById('iosKbModeSwitch');
  if (modeBtn) {
    modeBtn.textContent = IOS_KB_STATE.layout === 'symbols' ? 'ABC' : '123';
  }
}

function updateIosKbSuggestions(inputEl) {
  const box = document.getElementById('iosKbSuggestions');
  if (!box || !inputEl) return;

  let chips = [];
  if (inputEl.id === 'loginEmail') {
    chips = ['a.smirnov@technoprom.ru', '@cipr.ru', '@gmail.com', '.ru'];
  } else if (inputEl.id === 'loginPassword') {
    chips = ['CiprPass#2027', '#', '2027', '_'];
  } else if (inputEl.id === 'loginOtpCode') {
    chips = ['123456'];
  }

  box.innerHTML = chips.map(txt => `
    <button type="button" class="ios-kb-chip" data-insert="${txt}">${txt}</button>
  `).join('');

  box.querySelectorAll('.ios-kb-chip').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const target = IOS_KB_STATE.activeInput;
      if (!target) return;
      const val = btn.dataset.insert || '';
      if (val.indexOf('@') > 0 || val === 'CiprPass#2027' || val === '123456') {
        target.value = val;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        insertTextAtCursor(target, val);
      }
      target.focus({ preventScroll: true });
    });
  });
}

function showIosKeyboardFor(inputEl) {
  const frame = document.getElementById('phoneFrame');
  const screen = document.getElementById('phoneScreen');
  const keyboard = document.getElementById('iosKeyboard');
  const alphaEl = document.getElementById('iosKbAlpha');
  const numpadEl = document.getElementById('iosKbNumpad');
  if (!frame || !screen || !keyboard || !inputEl) return;
  if (IOS_KB_STATE.activeInput === inputEl && frame.classList.contains('kb-open')) return;

  clearTimeout(IOS_KB_STATE.scrollTimer);
  IOS_KB_STATE.activeInput = inputEl;
  const isOtp = inputEl.id === 'loginOtpCode' || inputEl.inputMode === 'numeric';

  if (alphaEl && numpadEl) {
    alphaEl.classList.toggle('hidden', isOtp);
    numpadEl.classList.toggle('hidden', !isOtp);
  }

  if (!isOtp) {
    IOS_KB_STATE.layout = 'en';
    IOS_KB_STATE.shift = false;
    renderIosKeyboardRows();
  }

  updateIosKbSuggestions(inputEl);
  frame.classList.add('kb-open');

  IOS_KB_STATE.scrollTimer = setTimeout(() => {
    if (IOS_KB_STATE.activeInput !== inputEl) return;
    const viewport = screen.getBoundingClientRect();
    const input = inputEl.getBoundingClientRect();
    const visibleHeight = Math.max(input.height, screen.clientHeight - keyboard.offsetHeight);
    screen.scrollTo({
      top: screen.scrollTop + input.top - viewport.top + (input.height - visibleHeight) / 2,
      behavior: 'smooth'
    });
  }, 120);
}

function hideIosKeyboard() {
  clearTimeout(IOS_KB_STATE.scrollTimer);
  const frame = document.getElementById('phoneFrame');
  if (frame) frame.classList.remove('kb-open');
  if (IOS_KB_STATE.activeInput) {
    IOS_KB_STATE.activeInput.blur();
    IOS_KB_STATE.activeInput = null;
  }
}

function toggleIosNumericLayer() {
  IOS_KB_STATE.layout = IOS_KB_STATE.layout === 'symbols' ? 'en' : 'symbols';
  renderIosKeyboardRows();
}

function cycleIosKeyboardLayout() {
  IOS_KB_STATE.layout = IOS_KB_STATE.layout === 'en' ? 'ru' : 'en';
  renderIosKeyboardRows();
}

function insertTextAtCursor(inputEl, text) {
  const maxLen = inputEl.maxLength > 0 ? inputEl.maxLength : 256;
  const start = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : inputEl.value.length;
  const end = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : inputEl.value.length;
  const nextVal = inputEl.value.slice(0, start) + text + inputEl.value.slice(end);
  if (nextVal.length > maxLen) return;
  inputEl.value = nextVal;
  const pos = start + text.length;
  try {
    inputEl.setSelectionRange(pos, pos);
  } catch (e) {}
  inputEl.dispatchEvent(new Event('input', { bubbles: true }));
}

function handleIosKeyPress(char) {
  const target = IOS_KB_STATE.activeInput || document.getElementById('loginEmail');
  if (!target) return;
  insertTextAtCursor(target, char);
}

function handleIosBackspace() {
  const target = IOS_KB_STATE.activeInput;
  if (!target) return;
  const start = typeof target.selectionStart === 'number' ? target.selectionStart : target.value.length;
  const end = typeof target.selectionEnd === 'number' ? target.selectionEnd : target.value.length;

  if (start !== end) {
    target.value = target.value.slice(0, start) + target.value.slice(end);
    try { target.setSelectionRange(start, start); } catch (e) {}
  } else if (start > 0) {
    target.value = target.value.slice(0, start - 1) + target.value.slice(start);
    try { target.setSelectionRange(start - 1, start - 1); } catch (e) {}
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
}

function handleIosReturn() {
  const target = IOS_KB_STATE.activeInput;
  if (target && target.id === 'loginEmail' && APP_LOGIN_STATE.mode === 'password') {
    const passEl = document.getElementById('loginPassword');
    if (passEl) {
      passEl.focus();
      return;
    }
  }
  hideIosKeyboard();
  handleParticipantLogin();
}

function setLoginTheme(theme) {
  APP_LOGIN_STATE.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('[data-theme-val]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeVal === theme);
  });
}

function setLoginAccent(accent) {
  APP_LOGIN_STATE.accent = accent;
  document.documentElement.setAttribute('data-accent', accent);
  document.querySelectorAll('[data-accent-val]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.accentVal === accent);
  });
}

function setAuthMode(mode) {
  const normalized = mode === 'code' ? 'code' : 'password';
  APP_LOGIN_STATE.mode = normalized;

  document.querySelectorAll('[data-auth-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.authMode === normalized);
  });

  const passGroup = document.getElementById('passwordFieldGroup');
  const codeGroup = document.getElementById('codeFieldGroup');
  if (passGroup) passGroup.classList.toggle('hidden', normalized !== 'password');
  if (codeGroup) codeGroup.classList.toggle('hidden', normalized !== 'code');

  hideIosKeyboard();
  clearLoginError();
}

function setLoginLang(lang) {
  APP_LOGIN_STATE.lang = lang;
  document.documentElement.setAttribute('lang', lang);
  document.querySelectorAll('[data-login-lang]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.loginLang === lang);
  });

  const dict = APP_LOGIN_I18N[lang] || APP_LOGIN_I18N.ru;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });

  const doneBtn = document.getElementById('iosKbDoneBtn');
  const spaceBtn = document.getElementById('iosKbSpaceBtn');
  const retBtn = document.getElementById('iosKbReturnBtn');
  if (doneBtn) doneBtn.textContent = dict.kbDone;
  if (spaceBtn) spaceBtn.textContent = dict.kbSpace;
  if (retBtn) retBtn.textContent = dict.kbReturn;
}

function togglePasswordVisibility() {
  const inp = document.getElementById('loginPassword');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

function triggerSendCode() {
  const btn = document.getElementById('sendCodeBtn');
  const dict = APP_LOGIN_I18N[APP_LOGIN_STATE.lang] || APP_LOGIN_I18N.ru;
  clearLoginError();
  if (btn) {
    btn.textContent = dict.codeSent;
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = dict.sendCode;
      btn.disabled = false;
    }, 3000);
  }
}

function showLoginError(msg) {
  const box = document.getElementById('loginErrorBox');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
}

function clearLoginError() {
  const box = document.getElementById('loginErrorBox');
  if (!box) return;
  box.classList.add('hidden');
  box.textContent = '';
}

function handleParticipantLogin(event) {
  if (event) event.preventDefault();
  clearLoginError();

  const dict = APP_LOGIN_I18N[APP_LOGIN_STATE.lang] || APP_LOGIN_I18N.ru;
  const email = (document.getElementById('loginEmail')?.value || '').trim();
  const pass = (document.getElementById('loginPassword')?.value || '').trim();
  const code = (document.getElementById('loginOtpCode')?.value || '').trim();

  if (!email) {
    showLoginError(dict.errEmptyEmail);
    return;
  }

  if (APP_LOGIN_STATE.mode === 'password') {
    if (!pass) {
      showLoginError(dict.errEmptyPass);
      return;
    }
  } else {
    if (code !== '123456') {
      showLoginError(dict.errCode);
      return;
    }
  }

  const sessionPayload = {
    email,
    userName: 'Смирнов Александр Викторович',
    badgeId: '8492-CIPR',
    packageType: 'БИЗНЕС',
    authMode: APP_LOGIN_STATE.mode,
    lang: APP_LOGIN_STATE.lang,
    theme: APP_LOGIN_STATE.theme,
    accent: APP_LOGIN_STATE.accent,
    loggedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(APP_SESSION_KEY, JSON.stringify(sessionPayload));
  } catch (e) {}

  window.location.href = 'app.html';
}

document.addEventListener('DOMContentLoaded', () => {
  setAuthMode('password');
  renderIosKeyboardRows();

  document.querySelectorAll('.login-form .field-input').forEach(inp => {
    inp.setAttribute('inputmode', 'none');
    inp.addEventListener('focus', () => showIosKeyboardFor(inp));
    inp.addEventListener('click', () => showIosKeyboardFor(inp));
  });

  document.getElementById('iosKeyboard')?.addEventListener('pointerdown', e => e.preventDefault());

  const screen = document.getElementById('phoneScreen');
  if (screen) {
    screen.addEventListener('mousedown', e => {
      if (!e.target.closest('.field-input') && !e.target.closest('.btn-eye')) {
        hideIosKeyboard();
      }
    });
  }
});
