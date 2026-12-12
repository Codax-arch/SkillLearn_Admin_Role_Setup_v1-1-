/* SkillLearn Firebase web configuration. Web config is not a service-account secret. */
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBey14tS4T660Rs8ZGVAiojGKEenddp_kE",
    authDomain: "skillearn-ad2cd.firebaseapp.com",
    projectId: "skillearn-ad2cd",
    storageBucket: "skillearn-ad2cd.firebasestorage.app",
    messagingSenderId: "75598302281",
    appId: "1:75598302281:web:7b7ffda16dac42a2a7c398",
    measurementId: "G-8TN1GTSJFE"
  };
  if (!window.firebase) { console.error('Firebase SDK did not load.'); return; }
  if (!window.firebase.apps.length) window.firebase.initializeApp(firebaseConfig);
})();
