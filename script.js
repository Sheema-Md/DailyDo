/* ToDoPro -
   Features preserved and integrated:
   - Multiple lists (sidebar)
   - Add / Edit / Delete tasks
   - Deadline, important flag, overdue/today indicators
   - Sort, filters (All/Active/Completed)
   - Theme palette (7 colors) persisted in localStorage
   - Clear All (top-right)
   - LocalStorage persistence


/* ---------- Storage keys ---------- */
const LS_TASKS = 'todo_tasks_v2';
const LS_LISTS = 'todo_lists_v2';
const LS_THEME = 'todo_theme_v2';
const LS_ACTIVE_LIST = 'todo_active_list_v2';

/* ---------- State ---------- */
let tasks = [];
let lists = [];
let activeList = 'General';
let filterState = 'all'; // all | active | completed
let sortState = 'date-asc';

/* ---------- DOM refs ---------- */
const listsContainer = document.getElementById('listsContainer');
const listSelect = document.getElementById('listSelect') || null;
const editListSelect = document.getElementById('editListSelect') || null;
const tasksList = document.getElementById('tasksList');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskInput = document.getElementById('taskInput');
const deadlineInput = document.getElementById('deadlineInput');
const headerToday = document.getElementById('todayDisplay');
const todayCount = document.getElementById('todayCount');
const sortSelect = document.getElementById('sortSelect');
const filterButtons = document.querySelectorAll('.filter-btn');
const addListBtn = document.getElementById('addListBtn');
const clearAllBtn = document.getElementById('clearAll');
const themeButtons = document.querySelectorAll('.theme-btn');
const activeListTitle = document.getElementById('activeListTitle');
const modal = document.getElementById('modal');
const editTitle = document.getElementById('editTitle');
const editDeadline = document.getElementById('editDeadline');
const saveEditBtn = document.getElementById('saveEditBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editListSelectEl = document.getElementById('editListSelect');
const mobileListDropdown = document.getElementById('mobileListDropdown');

/* ---------- Helpers ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const loadFromStorage = () => {
  try {
    tasks = JSON.parse(localStorage.getItem(LS_TASKS) || '[]');
    lists = JSON.parse(localStorage.getItem(LS_LISTS) || '[]');
    activeList = localStorage.getItem(LS_ACTIVE_LIST) || 'General';
  } catch (e) {
    tasks = []; lists = []; activeList = 'General';
  }
  if (!lists || lists.length === 0) lists = ['General', 'Work', 'Personal'];
  if (!lists.includes(activeList)) activeList = lists[0];
};

const saveToStorage = () => {
  localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
  localStorage.setItem(LS_LISTS, JSON.stringify(lists));
  localStorage.setItem(LS_ACTIVE_LIST, activeList);
};

const formatDateFriendly = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const opts = { weekday: 'short', month: 'short', day: 'numeric' };
  return d.toLocaleDateString(undefined, opts);
};

const isSameDay = (isoDate) => {
  if (!isoDate) return false;
  const a = new Date(isoDate);
  const b = new Date();
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
};

const isOverdue = (isoDate) => {
  if (!isoDate) return false;
  const d = new Date(isoDate);
  const today = new Date();
  d.setHours(23, 59, 59, 999);
  today.setHours(0, 0, 0, 0);
  return d < today;
};

/* ---------- Rendering ---------- */
/* ---------- Rendering ---------- */
const renderLists = () => {
  listsContainer.innerHTML = '';

  // quick-add select
  const selectEl = document.getElementById('listSelect');
  if (selectEl) selectEl.innerHTML = '';
  if (editListSelectEl) editListSelectEl.innerHTML = '';

  // render all lists in sidebar
  lists.forEach(name => {
    const li = document.createElement('li');
    li.textContent = name;
    li.dataset.list = name;
    li.className = name === activeList ? 'active' : '';

    li.addEventListener('click', () => {
      activeList = name;
      saveToStorage();
      render();
    });

    // only add delete button for desktop mode
    if (window.innerWidth > 700) {
      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn';
      delBtn.title = `Delete list "${name}"`;
      delBtn.innerHTML = '🗑';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Delete list "${name}" and its tasks?`)) {
          lists = lists.filter(l => l !== name);
          tasks = tasks.filter(t => t.list !== name);
          if (!lists.includes(activeList)) activeList = lists[0] || 'General';
          saveToStorage();
          render();
        }
      });
      li.appendChild(delBtn);
    }

    listsContainer.appendChild(li);

    // quick-add select options
    if (selectEl) {
      const opt = document.createElement('option');
      opt.value = name; opt.textContent = name;
      selectEl.appendChild(opt);
    }
    if (editListSelectEl) {
      const opt2 = document.createElement('option');
      opt2.value = name; opt2.textContent = name;
      editListSelectEl.appendChild(opt2);
    }
  });

  // reflect active list in quick-add select
  if (selectEl) selectEl.value = activeList;
  if (activeListTitle) activeListTitle.textContent = activeList;

  // Mobile dropdown
  if (mobileListDropdown) {
    mobileListDropdown.innerHTML = '';

    // add all lists
    lists.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      mobileListDropdown.appendChild(opt);
    });

    // add "+ New List" option
    const newOpt = document.createElement('option');
    newOpt.value = '__new__';
    newOpt.textContent = '+ New List…';
    mobileListDropdown.appendChild(newOpt);

    // set active list
    mobileListDropdown.value = activeList;

    // remove any existing mobile delete button
    const existingBtn = document.getElementById('mobileDeleteBtn');
    if (existingBtn) existingBtn.remove();

    // always create mobile delete button by default
    if (window.innerWidth <= 700) {
      const delBtn = document.createElement('button');
      delBtn.id = 'mobileDeleteBtn';
      delBtn.className = 'icon-btn';
      delBtn.title = `Delete list "${activeList}"`;
      delBtn.innerHTML = '🗑';
      delBtn.style.marginLeft = '8px';
      delBtn.addEventListener('click', () => {
        if (confirm(`Delete list "${activeList}" and its tasks?`)) {
          lists = lists.filter(l => l !== activeList);
          tasks = tasks.filter(t => t.list !== activeList);
          activeList = lists[0] || 'General';
          saveToStorage();
          render();
        }
      });

      // append immediately after dropdown
      mobileListDropdown.parentElement.appendChild(delBtn);
    }
  }
};




const renderTasks = () => {
  tasksList.innerHTML = '';

  let visible = tasks.filter(t => t.list === activeList);

  if (filterState === 'active') visible = visible.filter(t => !t.isCompleted);
  if (filterState === 'completed') visible = visible.filter(t => t.isCompleted);

  // sort
  if (sortState === 'date-asc') visible.sort((a, b) => (a.deadline || '') > (b.deadline || '') ? 1 : -1);
  else if (sortState === 'date-desc') visible.sort((a, b) => (a.deadline || '') < (b.deadline || '') ? 1 : -1);
  else if (sortState === 'important') visible.sort((a, b) => (b.isImportant - a.isImportant) || (a.createdAt < b.createdAt ? 1 : -1));
  else if (sortState === 'created-desc') visible.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  visible.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-card';
    li.dataset.id = task.id;

    const cb = document.createElement('div');
    cb.className = 'checkbox' + (task.isCompleted ? ' checked' : '');
    cb.title = 'Toggle complete';
    cb.innerHTML = task.isCompleted ? '✔' : '';

    cb.addEventListener('click', () => toggleComplete(task.id));

    const content = document.createElement('div');
    content.className = 'task-content';

    const title = document.createElement('div');
    title.className = 'task-title';
    if (task.isCompleted) title.classList.add('completed');

    const titleText = document.createElement('span');
    titleText.textContent = task.title;
    titleText.style.flex = '1';
    title.appendChild(titleText);



    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const parts = [];
    if (task.deadline) {
      const dl = document.createElement('span');
      dl.textContent = formatDateFriendly(task.deadline);
      if (isOverdue(task.deadline) && !task.isCompleted) dl.classList.add('overdue');
      else if (isSameDay(task.deadline)) dl.classList.add('badge');
      parts.push(dl.outerHTML);
    }
    parts.push(`<small>${task.list}</small>`);
    meta.innerHTML = parts.join(' • ');

    content.appendChild(title);
    content.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const impBtn = document.createElement('button');
    impBtn.className = 'icon-btn';
    impBtn.title = 'Toggle important';
    impBtn.innerHTML = task.isImportant ? '★' : '☆';
    impBtn.addEventListener('click', () => toggleImportant(task.id));

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn';
    editBtn.title = 'Edit task';
    editBtn.innerHTML = '✎';
    editBtn.addEventListener('click', () => openEditModal(task.id));

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-btn';
    delBtn.title = 'Delete';
    delBtn.innerHTML = '🗑';
    delBtn.addEventListener('click', () => { if (confirm('Delete this task?')) deleteTask(task.id); });

    actions.appendChild(impBtn);
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(cb);
    li.appendChild(content);
    li.appendChild(actions);
    tasksList.appendChild(li);
  });

  updateTodayCount();
};

/* ---------- CRUD ---------- */
const addTask = ({ title, deadline, listName }) => {
  if (!title || title.trim() === '') return;
  const t = {
    id: uid(),
    title: title.trim(),
    deadline: deadline || '',
    isCompleted: false,
    isImportant: false,
    list: listName || activeList,
    createdAt: Date.now()
  };
  tasks.push(t);
  saveToStorage(); render();
};

const deleteTask = (id) => {
  tasks = tasks.filter(t => t.id !== id);
  saveToStorage(); render();
};

const toggleComplete = (id) => {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.isCompleted = !t.isCompleted;
  saveToStorage(); render();
};

const toggleImportant = (id) => {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.isImportant = !t.isImportant;
  saveToStorage(); render();
};

const openEditModal = (id) => {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  modal.dataset.editId = id;
  editTitle.value = t.title;
  editDeadline.value = t.deadline || '';
  if (editListSelectEl) editListSelectEl.value = t.list;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
};

const saveEdit = () => {
  const id = modal.dataset.editId;
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.title = editTitle.value.trim() || t.title;
  t.deadline = editDeadline.value || '';
  t.list = editListSelectEl ? editListSelectEl.value : t.list;
  saveToStorage(); closeModal(); render();
};

const closeModal = () => {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  delete modal.dataset.editId;
};

const createList = (name) => {
  if (!name || !name.trim()) return;
  name = name.trim();
  if (!lists.includes(name)) lists.push(name);
  activeList = name;
  saveToStorage(); render();
};

/* ---------- Filters / Sorts / UI ---------- */
const applyFilter = (f) => {
  filterState = f;
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.filter === f));
  renderTasks();
};

const applySort = (s) => {
  sortState = s;
  renderTasks();
};

const updateHeaderDate = () => {

  const now = new Date();
  headerToday.textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};

const updateTodayCount = () => {
  const count = tasks.filter(t => t.list === activeList && t.deadline && isSameDay(t.deadline) && !t.isCompleted).length;
  if (todayCount) todayCount.textContent = `${count} task${count === 1 ? '' : 's'} today`;
};

/* ---------- Theme ---------- */
const applyTheme = (theme) => {
  const app = document.getElementById('app');
  app.setAttribute('data-theme', theme);
  localStorage.setItem(LS_THEME, theme);
  // small visual feedback for selected theme button
  themeButtons.forEach(b => b.classList.toggle('selected', b.dataset.theme === theme));
};

/* ---------- Events / Bind ---------- */

const bindEvents = () => {
  // Call renderLists initially
  renderLists();

  // Listen for window resize and re-render
  window.addEventListener('resize', () => {
    renderLists();
  });
  addTaskBtn.addEventListener('click', () => {
    addTask({
      title: taskInput.value,
      deadline: deadlineInput.value,
      listName: listSelect ? listSelect.value : activeList
    });

    taskInput.value = ''; deadlineInput.value = '';
  });


  if (mobileListDropdown) {
    mobileListDropdown.addEventListener('change', () => {
      const val = mobileListDropdown.value;

      if (val === '__new__') {
        const name = prompt('Enter new list name:');
        if (name && !lists.includes(name.trim())) createList(name.trim());
        mobileListDropdown.value = activeList; // reset to active list
      } else if (val === '__delete__') {
        if (confirm(`Delete list "${activeList}" and its tasks?`)) {
          lists = lists.filter(l => l !== activeList);
          tasks = tasks.filter(t => t.list !== activeList);
          activeList = lists[0] || 'General';
          saveToStorage();
          render();
        } else {
          mobileListDropdown.value = activeList; // reset if cancelled
        }
      } else {
        activeList = val;
        saveToStorage();
        render();
      }
    });
  }



  taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTaskBtn.click(); });
  deadlineInput.addEventListener("click", (e) => {
    e.stopPropagation();
  });
  addListBtn.addEventListener('click', () => {
    const name = prompt('New list name:');
    if (name) createList(name);
  });

  sortSelect.addEventListener('change', () => applySort(sortSelect.value));

  document.querySelectorAll('.filter-btn').forEach(btn => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));

  // list clicks handled in renderLists (dynamic)

  clearAllBtn.addEventListener('click', () => {
    if (confirm('Clear all tasks in this list?')) {
      tasks = tasks.filter(t => t.list !== activeList);
      saveToStorage(); render();
    }
  });

  themeButtons.forEach(btn => btn.addEventListener('click', () => applyTheme(btn.dataset.theme)));

  cancelEditBtn.addEventListener('click', closeModal);
  saveEditBtn.addEventListener('click', saveEdit);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
};

/* ---------- Boot ---------- */
const boot = () => {
  loadFromStorage();
  bindEvents();
  updateHeaderDate();

  // load theme
  const savedTheme = localStorage.getItem(LS_THEME) || 'light';
  applyTheme(savedTheme);

  render();
  // seed if empty
  if (tasks.length === 0) {
    tasks.push({ id: uid(), title: 'Welcome to ToDoPro — Microsoft To Do style', deadline: '', isCompleted: false, isImportant: true, list: activeList, createdAt: Date.now() });
    saveToStorage(); render();
  }
};

const render = () => {
  renderLists();
  renderTasks();
  updateHeaderDate();
  applyFilter(filterState);
  applySort(sortState);
};

boot();
