/* Firebase: inicio de sesión con Google y guardado en Firestore */
// La configuración se carga desde config.js (no se sube a git)
const FIREBASE_CONFIG = window.FIREBASE_CONFIG || null;
let firestore = null, currentUserId = null, loginInProgress = false;

function renderAuthBar(user) {
    document.getElementById('auth-bar').innerHTML = user
        ? `<span class="mu">Sesión: ${escapeHtml(user.email)}</span><button onclick="firebase.auth().signOut()">Cerrar sesión</button>`
        : `<button class="pri" onclick="signInWithGoogle()">Iniciar sesión con Google para guardar en la nube</button>`;
}
function signInWithGoogle() {
    if (loginInProgress) return;
    loginInProgress = true;

    const btn = document.querySelector('#gate .gate-btn');
    const label = btn ? btn.querySelector('span') : null;
    const originalText = label ? label.textContent : '';

    if (btn) btn.disabled = true;
    if (label) label.textContent = 'Iniciando sesión...';
    showStatus('');

    firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider())
        .catch(error => {
            if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
                showStatus('No se pudo iniciar sesión: ' + error.code);
            }
        })
        .finally(() => {
            loginInProgress = false;
            if (btn) btn.disabled = false;
            if (label) label.textContent = originalText;
        });
}
function initFirebase() {
    if (!FIREBASE_CONFIG || !window.firebase) return;
    document.body.classList.add('locked');
    firebase.initializeApp(FIREBASE_CONFIG);
    firestore = firebase.firestore();
    firebase.auth().onAuthStateChanged(async user => {
        currentUserId = user ? user.uid : null;
        renderAuthBar(user);
        if (!user) {
            document.body.classList.add('locked');
            try { localStorage.removeItem(LOCAL_STORAGE_KEY) } catch (error) { }
            state = { ...sampleData(), month: CURRENT_MONTH, tab: 'materials' };
            return;
        }
        const userDocument = firestore.doc('users/' + user.uid + '/app/estado');
        try {
            const snapshot = await userDocument.get();
            if (snapshot.exists) { loadData(JSON.parse(snapshot.data().json)); showStatus('Datos cargados desde la nube') }
            else { await userDocument.set({ json: JSON.stringify(dataSnapshot()) }); showStatus('Datos subidos a la nube') }
            renderApp();
            document.body.classList.remove('locked');
        } catch (error) { 
            showStatus('Error de Firebase: ' + (error.code || error.message)) 
        }
    });
}