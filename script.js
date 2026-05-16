// Supabase Configuration
const supabaseUrl = 'https://gqoraympsbmoaqxcgucx.supabase.co';
const supabaseKey = 'sb_publishable_zrpyYXilz3wWtUcAVaVxFw_VQZ8wr3i';
const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

// Resume Data State
let resumeData = {
    fullName: "Advaith Krishna",
    jobTitle: "Senior Software Engineer",
    email: "advaith@example.com",
    phone: "+1 234 567 890",
    location: "San Francisco, CA",
    summary: "Dedicated software engineer with 5+ years of experience in building scalable web applications. Expert in React, Node.js, and cloud architecture. Passionate about solving complex problems and delivering high-quality code.",
    experience: [
        {
            company: "Tech Solutions Inc.",
            role: "Senior Developer",
            duration: "2020 - Present",
            description: "• Led a team of 5 developers to rebuild the core dashboard\n• Improved application performance by 40%\n• Implemented automated testing reducing bugs by 25%"
        }
    ],
    education: [
        {
            school: "University of Technology",
            degree: "B.S. in Computer Science",
            year: "2016 - 2020"
        }
    ],
    skills: "React, JavaScript, TypeScript, Node.js, AWS, Docker, Git, UI/UX Design",
    template: "modern"
};

// DOM Elements
const resumePreview = document.getElementById('resumePreview');
const downloadBtn = document.getElementById('downloadBtn');
const tplButtons = document.querySelectorAll('.tpl-btn');

// Auth Elements
const authModal = document.getElementById('authModal');
const authForm = document.getElementById('authForm');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const toggleAuth = document.getElementById('toggleAuth');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const closeModal = document.querySelector('.close-modal');
const userProfile = document.getElementById('userProfile');
const userEmailSpan = document.getElementById('userEmail');
const logoutBtn = document.getElementById('logoutBtn');
const saveBtn = document.getElementById('saveBtn');
const dashboardBtn = document.getElementById('dashboardBtn');
const dashboardModal = document.getElementById('dashboardModal');
const closeDashboard = document.getElementById('closeDashboard');
const resumesList = document.getElementById('resumesList');
const toggleAuthBtn = document.getElementById('toggleAuthBtn');

let isSignUp = false;
let currentUser = null;
let currentResumeId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkUser();
    populateForm();
    renderPreview();
    setupEventListeners();
});

async function checkUser() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    updateUserUI(session?.user || null);
}

function updateUserUI(user) {
    currentUser = user;
    if (user) {
        userProfile.classList.remove('hidden');
        saveBtn.classList.remove('hidden');
        userEmailSpan.innerText = user.email;
        authModal.classList.remove('active');
    } else {
        userProfile.classList.add('hidden');
        saveBtn.classList.add('hidden');
        userEmailSpan.innerText = '';
    }
}

function setupEventListeners() {
    // Input changes
    document.querySelectorAll('.data-input').forEach(input => {
        input.addEventListener('input', updateData);
    });

    // Template selection
    tplButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tplButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            resumeData.template = btn.dataset.template;
            renderPreview();
        });
    });

    // Download PDF
    downloadBtn.addEventListener('click', () => {
        if (currentUser) {
            generatePDF();
        } else {
            openAuthModal();
        }
    });

    // Auth Listeners
    toggleAuthBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthState();
    });

    saveBtn.addEventListener('click', saveResume);
    dashboardBtn.addEventListener('click', openDashboard);
    closeDashboard.addEventListener('click', () => dashboardModal.classList.remove('active'));

    authForm.addEventListener('submit', handleAuth);
    closeModal.addEventListener('click', () => authModal.classList.remove('active'));
    logoutBtn.addEventListener('click', () => supabaseClient.auth.signOut());

    // Listen for auth changes
    supabaseClient.auth.onAuthStateChange((event, session) => {
        updateUserUI(session?.user || null);
    });
}

function toggleAuthState() {
    isSignUp = !isSignUp;
    authTitle.innerText = isSignUp ? 'Create Account' : 'Sign In to Download';
    authSubtitle.innerText = isSignUp ? 'Sign up to download your professional resume for free.' : 'Please sign in or create an account to download your professional resume.';
    authSubmitBtn.innerText = isSignUp ? 'Sign Up' : 'Sign In';
    toggleAuthBtn.innerText = isSignUp ? 'Sign In' : 'Sign Up';
    document.getElementById('switchText').innerHTML = isSignUp ? `Already have an account? <a href="#" id="toggleAuthBtn">Sign In</a>` : `Don't have an account? <a href="#" id="toggleAuthBtn">Sign Up</a>`;
    
    // Re-bind the click event to the new anchor
    document.getElementById('toggleAuthBtn').addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthState();
    });
}

function openAuthModal() {
    authModal.classList.add('active');
}

async function handleAuth(e) {
    e.preventDefault();
    const email = authEmail.value;
    const password = authPassword.value;

    authSubmitBtn.innerText = 'Processing...';
    authSubmitBtn.disabled = true;

    try {
        if (isSignUp) {
            const { error } = await supabaseClient.auth.signUp({ email, password });
            if (error) throw error;
            alert('Signup successful! You can now sign in.');
            toggleAuthState(); // Switch to sign in mode
        } else {
            const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
            if (error) throw error;
        }
    } catch (error) {
        alert(error.message);
    } finally {
        authSubmitBtn.innerText = isSignUp ? 'Sign Up' : 'Sign In';
        authSubmitBtn.disabled = false;
    }
}

async function saveResume() {
    if (!currentUser) {
        openAuthModal();
        return;
    }

    saveBtn.innerText = 'Saving...';
    saveBtn.disabled = true;

    const resumePayload = {
        user_id: currentUser.id,
        name: resumeData.fullName || 'Untitled Resume',
        data: resumeData,
        template: resumeData.template
    };

    try {
        let result;
        if (currentResumeId) {
            result = await supabaseClient.from('resumes').update(resumePayload).eq('id', currentResumeId);
        } else {
            result = await supabaseClient.from('resumes').insert(resumePayload).select().single();
            if (result.data) currentResumeId = result.data.id;
        }

        if (result.error) throw result.error;
        alert('Resume saved successfully!');
    } catch (error) {
        console.error('Error saving:', error);
        alert('Failed to save resume: ' + error.message);
    } finally {
        saveBtn.innerText = 'Save Progress';
        saveBtn.disabled = false;
    }
}

async function openDashboard() {
    dashboardModal.classList.add('active');
    fetchResumes();
}

async function fetchResumes() {
    resumesList.innerHTML = '<div class="loading-state">Loading your resumes...</div>';
    
    try {
        const { data, error } = await supabaseClient
            .from('resumes')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (data.length === 0) {
            resumesList.innerHTML = '<div class="empty-state"><p>You haven\'t saved any resumes yet.</p></div>';
            return;
        }

        resumesList.innerHTML = data.map(resume => `
            <div class="resume-card">
                <h3>${resume.name}</h3>
                <p>Saved on ${new Date(resume.created_at).toLocaleDateString()}</p>
                <div class="card-actions">
                    <button class="btn-primary btn-sm" onclick="loadResumeFromDb('${resume.id}')">Edit</button>
                    ${resume.pdf_url ? `<a href="${resume.pdf_url}" target="_blank" class="btn-secondary btn-sm" style="text-decoration:none; display:inline-flex; align-items:center; justify-content:center;">View PDF</a>` : ''}
                    <button class="btn-secondary btn-sm" onclick="deleteResume('${resume.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        resumesList.innerHTML = `<div class="error-state">Error loading resumes: ${error.message}</div>`;
    }
}

async function loadResumeFromDb(id) {
    try {
        const { data, error } = await supabaseClient
            .from('resumes')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        resumeData = data.data;
        currentResumeId = data.id;
        
        // Update UI
        populateForm();
        renderPreview();
        dashboardModal.classList.remove('active');
    } catch (error) {
        alert('Error loading resume: ' + error.message);
    }
}

window.loadResumeFromDb = loadResumeFromDb;

async function deleteResume(id) {
    if (!confirm('Are you sure you want to delete this resume?')) return;

    try {
        const { error } = await supabaseClient.from('resumes').delete().eq('id', id);
        if (error) throw error;
        fetchResumes();
        if (currentResumeId === id) currentResumeId = null;
    } catch (error) {
        alert('Error deleting: ' + error.message);
    }
}

window.deleteResume = deleteResume;

function updateData(e) {
    const id = e.target.id;
    const value = e.target.value;

    if (id === 'fullName') resumeData.fullName = value;
    if (id === 'jobTitle') resumeData.jobTitle = value;
    if (id === 'email') resumeData.email = value;
    if (id === 'phone') resumeData.phone = value;
    if (id === 'location') resumeData.location = value;
    if (id === 'summary') resumeData.summary = value;
    if (id === 'skills') resumeData.skills = value;

    // For dynamic lists, we need more specific handling
    if (e.target.closest('.dynamic-item')) {
        updateDynamicItems();
    }

    renderPreview();
}

function updateDynamicItems() {
    // Experience
    const expItems = document.querySelectorAll('#experienceList .dynamic-item');
    resumeData.experience = Array.from(expItems).map(item => ({
        company: item.querySelector('.company').value,
        role: item.querySelector('.role').value,
        duration: item.querySelector('.duration').value,
        description: item.querySelector('.description').value
    }));

    // Education
    const eduItems = document.querySelectorAll('#educationList .dynamic-item');
    resumeData.education = Array.from(eduItems).map(item => ({
        school: item.querySelector('.school').value,
        degree: item.querySelector('.degree').value,
        year: item.querySelector('.year').value
    }));
}

function addItem(listId) {
    const list = document.getElementById(listId);
    const newItem = document.createElement('div');
    newItem.className = 'dynamic-item';
    
    if (listId === 'experienceList') {
        newItem.innerHTML = `
            <input type="text" placeholder="Company Name" class="data-input company">
            <input type="text" placeholder="Role" class="data-input role">
            <div class="input-row">
                <input type="text" placeholder="Duration (e.g. 2020 - Present)" class="data-input duration">
            </div>
            <textarea placeholder="Key responsibilities..." class="data-input description"></textarea>
            <button class="remove-btn" onclick="this.parentElement.remove(); updateDynamicItems(); renderPreview();" style="color: #ef4444; background: none; border: none; cursor: pointer; font-size: 0.8rem; text-align: left; padding: 0;">Remove</button>
        `;
    } else {
        newItem.innerHTML = `
            <input type="text" placeholder="University/School" class="data-input school">
            <input type="text" placeholder="Degree" class="data-input degree">
            <input type="text" placeholder="Year" class="data-input year">
            <button class="remove-btn" onclick="this.parentElement.remove(); updateDynamicItems(); renderPreview();" style="color: #ef4444; background: none; border: none; cursor: pointer; font-size: 0.8rem; text-align: left; padding: 0;">Remove</button>
        `;
    }

    list.insertBefore(newItem, list.querySelector('.add-btn'));
    
    // Add listeners to new inputs
    newItem.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', () => {
            updateDynamicItems();
            renderPreview();
        });
    });
}

function populateForm() {
    document.getElementById('fullName').value = resumeData.fullName;
    document.getElementById('jobTitle').value = resumeData.jobTitle;
    document.getElementById('email').value = resumeData.email;
    document.getElementById('phone').value = resumeData.phone;
    document.getElementById('location').value = resumeData.location;
    document.getElementById('summary').value = resumeData.summary;
    document.getElementById('skills').value = resumeData.skills;

    // Populate Experience
    const expList = document.getElementById('experienceList');
    const expAddBtn = expList.querySelector('.add-btn');
    resumeData.experience.forEach((exp, index) => {
        const item = document.createElement('div');
        item.className = 'dynamic-item';
        item.innerHTML = `
            <input type="text" value="${exp.company}" placeholder="Company Name" class="data-input company">
            <input type="text" value="${exp.role}" placeholder="Role" class="data-input role">
            <div class="input-row">
                <input type="text" value="${exp.duration}" placeholder="Duration" class="data-input duration">
            </div>
            <textarea placeholder="Key responsibilities..." class="data-input description">${exp.description}</textarea>
            <button class="remove-btn" onclick="this.parentElement.remove(); updateDynamicItems(); renderPreview();">Remove</button>
        `;
        expList.insertBefore(item, expAddBtn);
    });

    // Populate Education
    const eduList = document.getElementById('educationList');
    const eduAddBtn = eduList.querySelector('.add-btn');
    resumeData.education.forEach((edu, index) => {
        const item = document.createElement('div');
        item.className = 'dynamic-item';
        item.innerHTML = `
            <input type="text" value="${edu.school}" placeholder="University/School" class="data-input school">
            <input type="text" value="${edu.degree}" placeholder="Degree" class="data-input degree">
            <input type="text" value="${edu.year}" placeholder="Year" class="data-input year">
            <button class="remove-btn" onclick="this.parentElement.remove(); updateDynamicItems(); renderPreview();">Remove</button>
        `;
        eduList.insertBefore(item, eduAddBtn);
    });

    // Add listeners to populated items
    document.querySelectorAll('.data-input').forEach(input => {
        input.addEventListener('input', () => {
            updateDynamicItems();
            renderPreview();
        });
    });
}

function renderPreview() {
    if (resumeData.template === 'modern') {
        renderModernTemplate();
    } else {
        renderClassicTemplate();
    }
}

function renderModernTemplate() {
    resumePreview.className = 'template-modern';
    resumePreview.innerHTML = `
        <div class="modern-sidebar">
            <h1>${resumeData.fullName || 'Your Name'}</h1>
            <p class="job-title">${resumeData.jobTitle || 'Your Job Title'}</p>
            
            <div class="sidebar-section">
                <h3>Contact</h3>
                <div class="sidebar-info-item">
                    <span>Email</span>
                    <span>${resumeData.email || 'email@example.com'}</span>
                </div>
                <div class="sidebar-info-item">
                    <span>Phone</span>
                    <span>${resumeData.phone || 'Phone Number'}</span>
                </div>
                <div class="sidebar-info-item">
                    <span>Location</span>
                    <span>${resumeData.location || 'City, Country'}</span>
                </div>
            </div>

            <div class="sidebar-section">
                <h3>Skills</h3>
                <div class="sidebar-info-item">
                    <p style="font-size: 0.85rem; line-height: 1.5;">${resumeData.skills || 'Your skills...'}</p>
                </div>
            </div>
        </div>
        <div class="modern-main">
            <section class="modern-section">
                <h2>Profile</h2>
                <p class="description" style="font-size: 0.95rem; line-height: 1.6;">${resumeData.summary || 'Write a brief professional summary...'}</p>
            </section>

            <section class="modern-section">
                <h2>Experience</h2>
                ${resumeData.experience.map(exp => `
                    <div class="modern-item">
                        <div class="modern-item-header">
                            <h3>${exp.role || ''}</h3>
                            <span class="duration">${exp.duration || ''}</span>
                        </div>
                        <div class="sub-header" style="font-weight: 600; color: #475569;">${exp.company || ''}</div>
                        <p class="description">${exp.description || ''}</p>
                    </div>
                `).join('')}
            </section>

            <section class="modern-section">
                <h2>Education</h2>
                ${resumeData.education.map(edu => `
                    <div class="modern-item">
                        <div class="modern-item-header">
                            <h3>${edu.degree || ''}</h3>
                            <span class="duration">${edu.year || ''}</span>
                        </div>
                        <div class="sub-header" style="font-weight: 600; color: #475569;">${edu.school || ''}</div>
                    </div>
                `).join('')}
            </section>
        </div>
    `;
}

function renderClassicTemplate() {
    resumePreview.className = 'template-classic';
    resumePreview.innerHTML = `
        <header class="classic-header">
            <h1>${resumeData.fullName || 'Your Name'}</h1>
            <div class="classic-contact">
                <span>${resumeData.email}</span>
                <span>${resumeData.phone}</span>
                <span>${resumeData.location}</span>
            </div>
        </header>

        <section class="classic-section">
            <h2>Professional Summary</h2>
            <p class="classic-description">${resumeData.summary}</p>
        </section>

        <section class="classic-section">
            <h2>Experience</h2>
            ${resumeData.experience.map(exp => `
                <div class="classic-item">
                    <div class="classic-item-header">
                        <span>${exp.company || 'Company Name'}</span>
                        <span>${exp.duration || 'Duration'}</span>
                    </div>
                    <div class="classic-item-sub">${exp.role || 'Role'}</div>
                    <p class="classic-description">${exp.description || ''}</p>
                </div>
            `).join('')}
        </section>

        <section class="classic-section">
            <h2>Education</h2>
            ${resumeData.education.map(edu => `
                <div class="classic-item">
                    <div class="classic-item-header">
                        <span>${edu.school || 'University Name'}</span>
                        <span>${edu.year || 'Year'}</span>
                    </div>
                    <div class="classic-item-sub">${edu.degree || 'Degree'}</div>
                </div>
            `).join('')}
        </section>

        <section class="classic-section">
            <h2>Skills</h2>
            <p class="classic-description">${resumeData.skills}</p>
        </section>
    `;
}

async function generatePDF() {
    const element = document.getElementById('resumePreview');
    const opt = {
        margin: 0,
        filename: `${resumeData.fullName.replace(/\s+/g, '_')}_Resume.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    downloadBtn.innerText = "Generating...";
    downloadBtn.disabled = true;

    try {
        // 1. Generate PDF as blob for upload
        const pdfWorker = html2pdf().set(opt).from(element);
        const pdfBlob = await pdfWorker.output('blob');
        
        // 2. Download locally for the user
        html2pdf().set(opt).from(element).save();

        // 3. Upload to Supabase Storage
        const fileName = `${currentUser.id}/${Date.now()}_resume.pdf`;
        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('resumes')
            .upload(fileName, pdfBlob, {
                contentType: 'application/pdf',
                upsert: true
            });

        if (uploadError) throw uploadError;

        // 4. Get Public URL
        const { data: { publicUrl } } = supabaseClient.storage
            .from('resumes')
            .getPublicUrl(fileName);

        // 5. Save/Update in Database with PDF URL
        await saveResumeSilently(publicUrl);

    } catch (error) {
        console.error('PDF Error:', error);
        alert('Resume downloaded, but failed to save cloud copy: ' + error.message);
    } finally {
        downloadBtn.innerHTML = '<span class="icon">📥</span> Download PDF';
        downloadBtn.disabled = false;
    }
}

// Helper to save without showing alert (used during PDF generation)
async function saveResumeSilently(pdfUrl) {
    const resumePayload = {
        user_id: currentUser.id,
        name: resumeData.fullName || 'Untitled Resume',
        data: resumeData,
        template: resumeData.template,
        pdf_url: pdfUrl
    };

    if (currentResumeId) {
        await supabaseClient.from('resumes').update(resumePayload).eq('id', currentResumeId);
    } else {
        const { data } = await supabaseClient.from('resumes').insert(resumePayload).select().single();
        if (data) currentResumeId = data.id;
    }
    fetchResumes();
}
