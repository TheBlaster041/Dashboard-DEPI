  
  
  let users = [], posts = [], comments = [];
  let currentEditingUser = null, currentEditingPost = null, usersTable;

  //LocalStorage helpers
  function saveToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }
  function loadFromStorage(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }

  //App init
  $(document).ready(function () {
    wireTheme();
    initializeApp();
  });

  //Theme
  function wireTheme(){
    applyTheme(localStorage.getItem('theme') || 'light');
    document.getElementById('themeToggle').addEventListener('click', () => {
      const next = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
      applyTheme(next);
    });
  }
  function applyTheme(mode){
    document.body.classList.toggle('dark-mode', mode === 'dark');
    document.getElementById('themeToggle').innerHTML =
      document.body.classList.contains('dark-mode') ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('theme', mode);
  }

  //App init
  async function initializeApp(){
    showLoader();
    toastr.options = { closeButton:true, newestOnTop:true, progressBar:true, positionClass:"toast-top-right" };

    try {
      await Promise.all([ loadUsers(), loadPosts(), loadComments() ]);
      initializeDataTable();
      updateStats();
      renderPosts();
      setTimeout(updateStats, 300);
      toastr.success('Dashboard loaded successfully!');
    } catch (err){
      console.error(err);
      toastr.error('Error loading dashboard data');
    } finally {
      hideLoader();
    }
  }

  //API + LocalStorage
  async function loadUsers(){
    const cached = loadFromStorage("users");
    if (cached) {
      users = cached;
      return;
    }
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/users');
      users = await res.json();
      saveToStorage("users", users);
    } catch (e) {
      console.error('Error loading users:', e);
      users = [];
    }
  }

  async function loadPosts(){
    const cached = loadFromStorage("posts");
    if (cached) {
      posts = cached;
      return;
    }
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/posts');
      posts = await res.json();
      saveToStorage("posts", posts);
    } catch (e) {
      console.error('Error loading posts:', e);
      posts = [];
    }
  }

  async function loadComments(){
    const cached = loadFromStorage("comments");
    if (cached) {
      comments = cached;
      return;
    }
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/comments');
      comments = await res.json();
      saveToStorage("comments", comments);
    } catch (e) {
      console.error('Error loading comments:', e);
      comments = [];
    }
  }

  //UI helpers
  function showLoader(){ document.getElementById('loader').classList.add('show'); }
  function hideLoader(){ document.getElementById('loader').classList.remove('show'); }
  function updateStats(){
    document.getElementById('usersCount').textContent = users.length;
    document.getElementById('postsCount').textContent = posts.length;
    document.getElementById('commentsCount').textContent = comments.length;
  }
  function showSection(btn, sectionName){
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionName).classList.add('active');
  }

  //DataTable
  function initializeDataTable(){
    if(usersTable){ usersTable.destroy(); }
    usersTable = $('#usersTable').DataTable({
      data: users,
      columns: [
        { data:'id' }, { data:'name' }, { data:'email' }, { data:'phone' }, { data:'website' },
        {
          data:null,
          render: (data,type,row) => `
            <button class="btn btn-warning btn-sm" onclick="editUser(${row.id})"><i class="fas fa-edit"></i></button>
            <button class="btn btn-danger btn-sm" onclick="deleteUser(${row.id})" style="margin-left:5px;"><i class="fas fa-trash"></i></button>
          `
        }
      ],
      responsive:true, pageLength:10, order:[[0,'asc']]
    });
    $('#usersTable_filter input').attr('placeholder','Search users...');
  }

  //Users
  function showAddUserModal(){
    currentEditingUser = null;
    document.getElementById('userModalTitle').textContent = 'Add User';
    document.getElementById('userForm').reset();
    document.getElementById('userModal').classList.add('show');
  }
  function editUser(userId){
    const user = users.find(u => u.id == userId);
    if(!user) return;
    currentEditingUser = user;
    document.getElementById('userModalTitle').textContent = 'Edit User';
    document.getElementById('userName').value = user.name || '';
    document.getElementById('userEmail').value = user.email || '';
    document.getElementById('userPhone').value = user.phone || '';
    document.getElementById('userWebsite').value = user.website || '';
    document.getElementById('userModal').classList.add('show');
  }
  function deleteUser(userId){
    if(confirm('Are you sure you want to delete this user?')){
      users = users.filter(u => u.id != userId);
      saveToStorage("users", users);
      usersTable.clear().rows.add(users).draw();
      updateStats();
      toastr.success('User deleted successfully!');
    }
  }
  document.getElementById('userForm').addEventListener('submit', function(e){
    e.preventDefault();
    const payload = {
      id: currentEditingUser ? currentEditingUser.id : (users.length ? Math.max(...users.map(u=>u.id))+1 : 1),
      name: document.getElementById('userName').value.trim(),
      email: document.getElementById('userEmail').value.trim(),
      phone: document.getElementById('userPhone').value.trim(),
      website: document.getElementById('userWebsite').value.trim()
    };
    if(currentEditingUser){
      users = users.map(u => u.id === payload.id ? payload : u);
      toastr.success('User updated');
    }else{
      users.push(payload);
      toastr.success('User added');
    }
    saveToStorage("users", users);
    usersTable.clear().rows.add(users).draw();
    updateStats();
    closeModal('userModal');
  });

  //Posts
  function showAddPostModal(){
    currentEditingPost = null;
    document.getElementById('postModalTitle').textContent = 'Add Post';
    document.getElementById('postForm').reset();
    document.getElementById('postModal').classList.add('show');
  }
  function editPost(postId){
    const post = posts.find(p => p.id == postId);
    if(!post) return;
    currentEditingPost = post;
    document.getElementById('postModalTitle').textContent = 'Edit Post';
    document.getElementById('postTitle').value = post.title || '';
    document.getElementById('postBody').value = post.body || '';
    document.getElementById('postUserId').value = post.userId || '';
    document.getElementById('postModal').classList.add('show');
  }
  function deletePost(postId){
    if(confirm('Are you sure you want to delete this post?')){
      posts = posts.filter(p => p.id != postId);
      saveToStorage("posts", posts);
      renderPosts();
      updateStats();
      toastr.success('Post deleted successfully!');
    }
  }
  document.getElementById('postForm').addEventListener('submit', function(e){
    e.preventDefault();
    const payload = {
      id: currentEditingPost ? currentEditingPost.id : (posts.length ? Math.max(...posts.map(p=>p.id))+1 : 1),
      title: document.getElementById('postTitle').value.trim(),
      body: document.getElementById('postBody').value.trim(),
      userId: Number(document.getElementById('postUserId').value)
    };
    if(currentEditingPost){
      posts = posts.map(p => p.id === payload.id ? payload : p);
      toastr.success('Post updated');
    }else{
      posts.push(payload);
      toastr.success('Post added');
    }
    saveToStorage("posts", posts);
    renderPosts();
    updateStats();
    closeModal('postModal');
  });

  //Render posts
  function renderPosts(){
    const searchTerm = (document.getElementById('postSearch').value || '').toLowerCase();
    const filtered = posts.filter(post =>
      post.title.toLowerCase().includes(searchTerm) ||
      post.body.toLowerCase().includes(searchTerm)
    );
    const grid = document.getElementById('postsGrid');
    grid.innerHTML = '';
    filtered.forEach(post => {
      const user = users.find(u => u.id == post.userId);
      const el = document.createElement('div');
      el.className = 'post-card animate__animated animate__fadeIn';
      el.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:1rem;">
          <div style="flex:1;">
            <h4 style="margin-bottom:.5rem; color:var(--primary-color);">${escapeHtml(post.title)}</h4>
            <p style="color:#64748b; font-size:.875rem;">By: ${user ? escapeHtml(user.name) : 'Unknown User'}</p>
          </div>
          <div style="display:flex; gap:.5rem;">
            <button class="btn btn-warning btn-sm" onclick="editPost(${post.id})"><i class="fas fa-edit"></i></button>
            <button class="btn btn-danger btn-sm" onclick="deletePost(${post.id})"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <p style="margin-bottom:1rem;">${escapeHtml(post.body)}</p>
      `;
      grid.appendChild(el);
    });
  }

  function escapeHtml(str){ return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s])); }
  function closeModal(id){ document.getElementById(id).classList.remove('show'); }