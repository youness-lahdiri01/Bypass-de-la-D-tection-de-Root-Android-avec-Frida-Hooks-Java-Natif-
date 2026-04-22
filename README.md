# LAB — Bypass de la Détection de Root Android avec Frida (Hooks Java & Natif)

##  Objectif

Analyser les mécanismes de détection de root dans une application Android et comprendre leur comportement à l’exécution à l’aide de Frida (instrumentation dynamique).

##  Environnement

* Émulateur Android (AVD)
* ADB configuré
* Frida (client + frida-server)
* Application Android cible

##  Étape 1 — Vérification de la connexion

```bash
adb devices
frida-ps -Uai
```

Objectif : vérifier que l’émulateur est détecté et que Frida fonctionne correctement.

##  Étape 2 — Identification du package

```bash
frida-ps -Uai
```

Exemple :

```text
Uncrackable Level      owasp.mstg.uncrackable
```

##  Étape 3 — Script d’observation

Création d’un script Frida (`observer.js`) permettant d’observer :

* l’accès aux fichiers système (`su`, `busybox`)
* les propriétés système (`Build.FINGERPRINT`)
* les appels Java (`File.exists`, `Runtime.exec`)
* les appels natifs (`open`, `access`, `stat`, etc.)

## 🚀 Étape 4 — Lancement de l’analyse

```bash
frida -U -f owasp.mstg.uncrackable -l observer.js
```

##  Résultats observés

### 🔹 Propriétés système

```text
Build.FINGERPRINT = google/sdk_gphone_x86/...:userdebug/dev-keys
```

 Indique un environnement de test/debug détectable.

### 🔹 Vérification de fichiers root

```text
File.exists(/system/xbin/su) => true
```

 La présence du binaire `su` confirme un environnement root.

### 🔹 Comportement de l’application

```text
Process crashed: Trace/BPT trap
libfoo.so → goodbye() → raise(SIGABRT)
```

 L’application se termine volontairement après détection.

##  Analyse

L’application implémente plusieurs mécanismes de détection :

* vérification de fichiers sensibles (`su`, `busybox`)
* lecture des propriétés système (`userdebug`, `dev-keys`)
* logique native de protection dans `libfoo.so`

Une fois un indicateur root détecté, la fonction `goodbye()` est appelée, ce qui entraîne :

```text
raise(SIGABRT)
```

 arrêt immédiat du processus.

# 📸 Résultat du Bypass avec Frida

## 🔧 Exécution du script

```bash
frida -U -f owasp.mstg.uncrackable2 -l bypass_native.js
```

---

## 🖼️ Capture d’écran

<img width="1919" height="1029" alt="Screenshot 2026-04-22 144941" src="https://github.com/user-attachments/assets/12fa9516-c212-4922-8eef-a3cbc39f2fb0" />

---

##  Analyse du résultat

* ✔️ Hook de `Build.TAGS` → remplacé par `release-keys`
* ✔️ Bypass Java installé (`File.exists`, `Runtime.exec`)
* ✔️ Hook natif actif (`libc`, `libfoo.so`)
* ✔️ Détection de root neutralisée
* ✔️ L’application ne crash plus (contrairement au comportement initial)

---

##  Explication

Initialement, l’application :

* détecte le root
* appelle `goodbye()` dans `libfoo.so`
* exécute `raise(SIGABRT)` → crash

Après bypass :

* les vérifications retournent des valeurs “propres”
* aucune détection de root
* le flux normal de l’application continue

---

##  Résultat final

✔️ Application protégée contournée
✔️ Détection de root bypassée
✔️ Instrumentation dynamique réussie

---

##  Outils utilisés

* Frida
* ADB
* Android Emulator
* JADX

##  Auteur

Youness Lahdiri
