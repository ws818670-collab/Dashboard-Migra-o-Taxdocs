// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Configuração do seu novo projeto Firebase (substitua pelos valores reais)
const firebaseConfig = {
  apiKey: "AIzaSyD-2CrQSpsW7vqpWkSP_KxvGbHgICWECOU",
  authDomain: "migracao-taxdocs-20-novo.firebaseapp.com",
  projectId: "migracao-taxdocs-20-novo",  // ID exato do seu novo projeto
  storageBucket: "migracao-taxdocs-20-novo.appspot.com",
  messagingSenderId: "950289151919",
  appId: "1:950289151919:web:39b5f512eb542b1f54e15a"
};

// Inicializar o Firebase
const app = initializeApp(firebaseConfig);

// Inicializar e exportar o Firestore (é aqui que 'db' é criado e exportado)
export const db = getFirestore(app);