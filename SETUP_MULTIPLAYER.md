# Attivazione multiplayer e chat vocale
Il sito statico funziona anche senza database in modalità individuale. Per giocare online:
1. In Cloudflare, creare un database D1 esclusivamente per questo gioco, ad esempio `diva-crew-game`.
2. In Workers & Pages > ultimo-segreto-3d > Settings > Bindings, aggiungere un binding D1 con nome variabile esattamente `DIVA_DB` e scegliere il database appena creato. Configurare Production.
3. Pubblicare di nuovo il progetto: Pages Functions crea automaticamente le tabelle al primo utilizzo.
4. Aprire il gioco in due browser distinti, scegliere due ruoli diversi e lo stesso codice stanza. Verificare che gli avatar e i progressi si sincronizzino.
5. Premere il microfono, autorizzarlo e verificare la voce fra due dispositivi. Le tracce audio viaggiano con WebRTC; il server conserva solo segnali temporanei. Non è integrato un relay TURN: alcune reti restrittive potrebbero impedire la connessione audio.
La pubblicazione originale del prototipo resta accessibile via `/demo.html`. La grafica è Three.js; le sembianze degli avatar sono provvisorie.
