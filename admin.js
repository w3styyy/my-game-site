// =============================================
// ЛАБОРАТОРНАЯ №10: Административная панель (js/admin.js)
// =============================================
const FIRESTORE_URL = 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
const PLACEHOLDER_IMG = 'img/placeholder.svg';

// ⚠️ ВАШ EMAIL АДМИНИСТРАТОРА: зарегистрируйте пользователя с таким email
const ADMIN_EMAIL = 'admin@mail.ru';

function escapeHtml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

let adminGames = []; // кэш игр для экспорта в CSV

// ----- Аутентификация (модальное окно, как в ЛР8) -----
const AUTH_URL = 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';

document.addEventListener('DOMContentLoaded', function () {
  // ЭЛЕМЕНТЫ
  const loginBtn = document.getElementById('login-btn');
  const authModal = document.getElementById('auth-modal');
  const modalClose = document.getElementById('modal-close');
  const userMenu = document.getElementById('user-menu');

  // На страницах без окна входа ничего не делаем
  if (!loginBtn || !authModal) return;

  // ОТКРЫТИЕ МОДАЛЬНОГО ОКНА
  loginBtn.addEventListener('click', function () {
    authModal.classList.add('active');
    console.log('🔐 Открыто модальное окно аутентификации');
  });

  // ЗАКРЫТИЕ МОДАЛЬНОГО ОКНА
  if (modalClose) {
    modalClose.addEventListener('click', function () {
      authModal.classList.remove('active');
    });
  }

  authModal.addEventListener('click', function (event) {
    if (event.target === authModal) {
      authModal.classList.remove('active');
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && authModal.classList.contains('active')) {
      authModal.classList.remove('active');
    }
  });

  // ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
  const tabs = document.querySelectorAll('.auth-tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const tabName = tab.getAttribute('data-tab');
      document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
      document.getElementById(tabName + '-form').classList.add('active');
    });
  });

  // РЕГИСТРАЦИЯ
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;

      try {
        const { createUserWithEmailAndPassword, updateProfile } = await import(AUTH_URL);

        const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });

        console.log('✅ Регистрация успешна:', userCredential.user.email);
        alert('✅ Вы успешно зарегистрированы!');
        registerForm.reset();
        authModal.classList.remove('active');
        // обновляем имя в меню (displayName появляется после updateProfile)
        const nameEl = document.getElementById('user-display-name');
        if (nameEl) nameEl.textContent = name || email.split('@')[0];
      } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        handleAuthError(error);
      }
    });
  }

  // ВХОД
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      try {
        const { signInWithEmailAndPassword } = await import(AUTH_URL);
        const userCredential = await signInWithEmailAndPassword(window.auth, email, password);

        console.log('✅ Вход выполнен:', userCredential.user.email);
        alert('✅ Вы успешно вошли!');
        loginForm.reset();
        authModal.classList.remove('active');
      } catch (error) {
        console.error('❌ Ошибка входа:', error);
        handleAuthError(error);
      }
    });
  }

  // ВЫХОД
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async function () {
      try {
        const { signOut } = await import(AUTH_URL);
        await signOut(window.auth);
        console.log('✅ Выход выполнен');
        alert('Вы вышли из аккаунта');
      } catch (error) {
        console.error('❌ Ошибка выхода:', error);
      }
    });
  }

  // ОТСЛЕЖИВАНИЕ СОСТОЯНИЯ
  waitForAuthForModal();
});

// ОЖИДАНИЕ FIREBASE AUTH
function waitForAuthForModal() {
  if (window.firebaseReady && window.auth) {
    trackAuthStateForModal();
  } else {
    setTimeout(waitForAuthForModal, 100);
  }
}

// ОТСЛЕЖИВАНИЕ ВХОДА/ВЫХОДА
async function trackAuthStateForModal() {
  const { onAuthStateChanged } = await import(AUTH_URL);

  onAuthStateChanged(window.auth, function (user) {
    const loginBtn = document.getElementById('login-btn');
    const userMenu = document.getElementById('user-menu');
    const addGameWrapper = document.getElementById('add-game-wrapper');

    if (user) {
      console.log('👤 Пользователь авторизован:', user.email);
      loginBtn.style.display = 'none';
      userMenu.style.display = 'flex';
      document.getElementById('user-display-name').textContent =
        user.displayName || user.email.split('@')[0];

      // Самостоятельная работа: форма добавления игры видна только после входа
      if (addGameWrapper) {
        addGameWrapper.style.display = 'block';
      }
    } else {
      console.log('👤 Пользователь не авторизован');
      loginBtn.style.display = 'block';
      userMenu.style.display = 'none';

      if (addGameWrapper) {
        addGameWrapper.style.display = 'none';
      }
    }
  });
}

// ОБРАБОТКА ОШИБОК
function handleAuthError(error) {
  switch (error.code) {
    case 'auth/email-already-in-use':
      alert('❌ Этот email уже используется');
      break;
    case 'auth/invalid-email':
      alert('❌ Неверный формат email');
      break;
    case 'auth/weak-password':
      alert('❌ Пароль слишком простой (мин. 6 символов)');
      break;
    case 'auth/user-not-found':
      alert('❌ Пользователь не найден');
      break;
    case 'auth/wrong-password':
      alert('❌ Неверный пароль');
      break;
    case 'auth/invalid-credential':
      alert('❌ Неверный email или пароль');
      break;
    default:
      alert('❌ Ошибка: ' + error.message);
  }
}

// =============================================
// ПРОВЕРКА ДОСТУПА (только администратор)
// =============================================
document.addEventListener('DOMContentLoaded', function () {
  waitForAuthForAdmin();
  setupAdminUI();
});

function waitForAuthForAdmin() {
  if (window.firebaseReady && window.auth) {
    checkAdminAccess();
  } else {
    setTimeout(waitForAuthForAdmin, 100);
  }
}

async function checkAdminAccess() {
  const { onAuthStateChanged } = await import(AUTH_URL);

  onAuthStateChanged(window.auth, function (user) {
    const adminContent = document.getElementById('admin-content');
    const accessDenied = document.getElementById('access-denied');

    if (user && user.email === 'nikitos@ruc.su') {
      console.log('✅ Доступ разрешён - администратор');
      adminContent.style.display = 'block';
      accessDenied.style.display = 'none';
      document.getElementById('admin-email').textContent = user.email;

      if (typeof loadAdminGames === 'function') loadAdminGames();
      if (typeof loadStats === 'function') loadStats();
    } else {
      console.log('⛔ Доступ запрещён');
      adminContent.style.display = 'none';
      accessDenied.style.display = 'block';
    }
  });
}

// =============================================
// ТАБЛИЦА ИГР
// =============================================
async function loadAdminGames() {
  const tbody = document.getElementById('admin-games-body');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Загрузка...</td></tr>';

  try {
    const { collection, getDocs } = await import(FIRESTORE_URL);
    const snapshot = await getDocs(collection(window.db, 'igrulki'));

    adminGames = [];
    snapshot.forEach(function (doc) {
      adminGames.push({ id: doc.id, ...doc.data() });
    });

    if (adminGames.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Игр пока нет</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    adminGames.forEach(function (game) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(game.id)}</td>
        <td>${escapeHtml(game.title)}</td>
        <td>${escapeHtml(game.genre)}</td>
        <td>${escapeHtml(game.rating)}</td>
        <td>
          <div class="admin-actions-cell">
            <button class="mini-btn edit" data-id="${escapeHtml(game.id)}">✏️ Изменить</button>
            <button class="mini-btn delete" data-id="${escapeHtml(game.id)}">🗑️ Удалить</button>
          </div>
        </td>`;
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('❌ Ошибка загрузки игр:', error);
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #e74c3c;">❌ Ошибка загрузки: ' + escapeHtml(error.message) + '</td></tr>';
  }
}

// =============================================
// СТАТИСТИКА
// =============================================
async function loadStats() {
  try {
    const { collection, getDocs } = await import(FIRESTORE_URL);
    const gamesSnap = await getDocs(collection(window.db, 'igrulki'));
    const scoresSnap = await getDocs(collection(window.db, 'scores'));

    let sum = 0;
    let counted = 0;
    gamesSnap.forEach(function (doc) {
      const r = Number(doc.data().rating);
      if (!isNaN(r)) { sum += r; counted++; }
    });

    document.getElementById('stat-games').textContent = gamesSnap.size;
    document.getElementById('stat-scores').textContent = scoresSnap.size;
    document.getElementById('stat-avg').textContent = counted ? (sum / counted).toFixed(1) : '0';
  } catch (error) {
    console.error('❌ Ошибка статистики:', error);
  }
}

// =============================================
// УДАЛЕНИЕ И РЕДАКТИРОВАНИЕ
// =============================================
async function deleteAdminGame(id) {
  if (!confirm('Вы уверены, что хотите удалить эту игру?')) return;

  try {
    const { doc, deleteDoc } = await import(FIRESTORE_URL);
    await deleteDoc(doc(window.db, 'igrulki', id));
    console.log('✅ Игра удалена!');
    alert('✅ Игра успешно удалена!');
    loadAdminGames();
    loadStats();
  } catch (error) {
    console.error('❌ Ошибка удаления:', error);
    alert('❌ Ошибка при удалении: ' + error.message);
  }
}

async function openAdminEditModal(id) {
  try {
    const { doc, getDoc } = await import(FIRESTORE_URL);
    const docSnap = await getDoc(doc(window.db, 'games', id));
    if (!docSnap.exists()) {
      alert('❌ Игра не найдена');
      return;
    }
    const game = docSnap.data();
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-title').value = game.title || '';
    document.getElementById('edit-genre').value = game.genre || '';
    document.getElementById('edit-rating').value = game.rating || 0;
    document.getElementById('edit-imageUrl').value = game.imageUrl || '';
    document.getElementById('edit-modal').classList.add('active');
  } catch (error) {
    console.error('❌ Ошибка:', error);
    alert('❌ Ошибка загрузки данных: ' + error.message);
  }
}

// =============================================
// ЭКСПОРТ В CSV (самостоятельная работа)
// =============================================
function exportToCSV() {
  if (adminGames.length === 0) {
    alert('⚠️ Нет данных для экспорта');
    return;
  }

  const quote = function (v) {
    return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
  };

  const header = ['id', 'title', 'genre', 'rating', 'imageUrl', 'releaseDate'];
  const rows = adminGames.map(function (g) {
    return header.map(function (key) { return quote(g[key]); }).join(',');
  });

  // BOM — чтобы Excel правильно показал кириллицу
  const csv = '\uFEFF' + header.join(',') + '\n' + rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'games_' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  console.log('📥 CSV экспортирован');
}

// =============================================
// ОБРАБОТЧИКИ ИНТЕРФЕЙСА АДМИНКИ
// =============================================
function setupAdminUI() {
  const tbody = document.getElementById('admin-games-body');
  const modal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');

  // Кнопки в таблице (делегирование событий)
  tbody.addEventListener('click', function (event) {
    const btn = event.target.closest('.mini-btn');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    if (btn.classList.contains('delete')) deleteAdminGame(id);
    if (btn.classList.contains('edit')) openAdminEditModal(id);
  });

  document.getElementById('export-csv').addEventListener('click', exportToCSV);
  document.getElementById('refresh-btn').addEventListener('click', function () {
    loadAdminGames();
    loadStats();
  });

  // Выход из админки
  document.getElementById('admin-logout').addEventListener('click', async function () {
    try {
      const { signOut } = await import(AUTH_URL);
      await signOut(window.auth);
      window.location.href = 'index.html';
    } catch (error) {
      console.error('❌ Ошибка выхода:', error);
    }
  });

  // Форма редактирования
  editForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const id = document.getElementById('edit-id').value;
    const title = document.getElementById('edit-title').value.trim();
    const genre = document.getElementById('edit-genre').value.trim();
    const rating = parseFloat(document.getElementById('edit-rating').value);
    const imageUrl = document.getElementById('edit-imageUrl').value.trim();

    if (!title || !genre || isNaN(rating)) {
      alert('❌ Заполните все обязательные поля!');
      return;
    }
    try {
      const { doc, updateDoc } = await import(FIRESTORE_URL);
      await updateDoc(doc(window.db, 'igrulki', id), { title, genre, rating, imageUrl });
      alert('✅ Игра успешно обновлена!');
      modal.classList.remove('active');
      editForm.reset();
      loadAdminGames();
      loadStats();
    } catch (error) {
      console.error('❌ Ошибка обновления:', error);
      alert('❌ Ошибка при обновлении: ' + error.message);
    }
  });

  document.getElementById('cancel-edit').addEventListener('click', function () {
    modal.classList.remove('active');
    editForm.reset();
  });
  modal.addEventListener('click', function (event) {
    if (event.target === modal) {
      modal.classList.remove('active');
      editForm.reset();
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && modal.classList.contains('active')) {
      modal.classList.remove('active');
      editForm.reset();
    }
  });

  // Форма добавления игры (перенос из ЛР6 в админку)
  const form = document.getElementById('add-game-form');
  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      const title = document.getElementById('title').value.trim();
      const genre = document.getElementById('genre').value.trim();
      const rating = parseFloat(document.getElementById('rating').value);
      const imageUrl = document.getElementById('imageUrl').value.trim();

      if (!title || !genre || isNaN(rating)) {
        alert('❌ Заполните все обязательные поля!');
        return;
      }
      try {
        const { collection, addDoc } = await import(FIRESTORE_URL);
        await addDoc(collection(window.db, 'igrulki'), {
          title, genre, rating,
          imageUrl: imageUrl || PLACEHOLDER_IMG
        });
        console.log('✅ Игра добавлена!');
        alert('✅ Игра успешно добавлена!');
        form.reset();
        loadAdminGames();
        loadStats();
      } catch (error) {
        console.error('❌ Ошибка:', error);
        alert('❌ Ошибка при добавлении: ' + error.message);
      }
    });
  }
}
