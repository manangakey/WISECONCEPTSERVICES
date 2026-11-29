// =============================================
// PUBLICITÉ « PROMO CALENDRIERS » DE LA PAGE D'ACCUEIL
// Activée / désactivée dans l'administration (Contenu > Promo calendriers).
// Elle apparaît une fois par visite (fermée = plus affichée jusqu'à la prochaine visite).
// /?promo=revoir l'affiche de nouveau (lien « Voir la publicité » de l'administration).
// =============================================
(function () {
    if (!window.fetch) return;
    var CLE = 'wcs-promo-calendrier-vue';
    var forcer = /[?&]promo=revoir\b/.test(window.location.search);
    try { if (!forcer && sessionStorage.getItem(CLE)) return; } catch (e) {}

    fetch('/commande-calendrier?etat=1', { cache: 'no-store', headers: { Accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
            if (!d || !d.pub) return;
            var afficher = function () { setTimeout(function () { creer(d); }, 1400); };
            if (document.readyState === 'complete') afficher(); else window.addEventListener('load', afficher);
        })
        .catch(function () {});

    function el(tag, classe, texte) {
        var n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texte) n.textContent = texte;
        return n;
    }

    function joursRestants(fin) {
        if (!fin) return -1;
        var t = new Date(fin + 'T23:59:59+01:00').getTime() - Date.now();
        return t < 0 ? -1 : Math.floor(t / 864e5);
    }

    function creer(d) {
        if (document.getElementById('wcs-promo')) return;
        try { sessionStorage.setItem(CLE, '1'); } catch (e) {}
        injecterStyle();
        var precedent = document.activeElement;

        var fond = el('div', 'wp-fond');
        fond.id = 'wcs-promo';
        var boite = el('div', 'wp-boite');
        boite.setAttribute('role', 'dialog');
        boite.setAttribute('aria-modal', 'true');
        boite.setAttribute('aria-labelledby', 'wp-titre');

        var fermer = el('button', 'wp-fermer');
        fermer.type = 'button';
        fermer.setAttribute('aria-label', 'Fermer la publicité');
        fermer.innerHTML = '&times;';

        // Visuel : les maquettes en éventail
        var visuel = el('div', 'wp-visuel n' + Math.min(3, d.images.length));
        visuel.setAttribute('aria-hidden', 'true');
        d.images.slice(0, 3).forEach(function (src, i) {
            var img = el('img');
            img.src = src;
            img.alt = '';
            img.style.setProperty('--i', i);
            visuel.appendChild(img);
        });
        var ruban = el('span', 'wp-ruban', 'PROMO');
        visuel.appendChild(ruban);

        // Texte
        var texte = el('div', 'wp-texte');
        var sur = el('span', 'wp-sur');
        sur.innerHTML = '<i class="bi bi-gift"></i> Offre de décembre';
        var titre = el('h2', 'wp-titre', d.titre || 'Vos calendriers personnalisés');
        titre.id = 'wp-titre';
        texte.append(sur, titre);
        if (d.texte) texte.appendChild(el('p', 'wp-message', d.texte));
        var jours = joursRestants(d.fin);
        if (jours >= 0) {
            var urgence = el('p', 'wp-urgence');
            urgence.innerHTML = '<i class="bi bi-alarm"></i> ' + (jours === 0 ? 'Dernier jour de l\'offre !' : 'Plus que <strong>' + jours + ' jour' + (jours > 1 ? 's' : '') + '</strong> pour en profiter');
            texte.appendChild(urgence);
        }
        var cta = el('a', 'wp-cta');
        cta.href = d.lien || '/commande-calendrier';
        cta.innerHTML = '<span></span><i class="bi bi-arrow-right"></i>';
        cta.firstChild.textContent = d.bouton;
        var plusTard = el('button', 'wp-plus-tard', 'Plus tard');
        plusTard.type = 'button';
        var actions = el('div', 'wp-actions');
        actions.append(cta, plusTard);
        texte.appendChild(actions);

        boite.append(fermer, visuel, texte);
        fond.appendChild(boite);
        document.body.appendChild(fond);
        requestAnimationFrame(function () { requestAnimationFrame(function () { fond.classList.add('ouvert'); }); });
        setTimeout(function () { try { cta.focus({ preventScroll: true }); } catch (e) { cta.focus(); } }, 450);

        function fin() {
            fond.classList.remove('ouvert');
            fond.classList.add('ferme');
            document.removeEventListener('keydown', clavier);
            setTimeout(function () {
                fond.remove();
                if (precedent && precedent.focus) precedent.focus();
            }, 400);
        }
        function clavier(e) {
            if (e.key === 'Escape') fin();
            if (e.key === 'Tab') {   // le focus reste dans la publicité
                var f = [fermer, cta, plusTard];
                var i = f.indexOf(document.activeElement);
                e.preventDefault();
                f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
            }
        }
        fermer.addEventListener('click', fin);
        plusTard.addEventListener('click', fin);
        fond.addEventListener('click', function (e) { if (e.target === fond) fin(); });
        document.addEventListener('keydown', clavier);
    }

    function injecterStyle() {
        if (document.getElementById('wcs-promo-style')) return;
        // Icônes Bootstrap : chargées seulement si la page ne les a pas déjà
        if (!document.querySelector('link[href*="bootstrap-icons"]')) {
            var icones = el('link');
            icones.rel = 'stylesheet';
            icones.href = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css';
            document.head.appendChild(icones);
        }
        var s = el('style');
        s.id = 'wcs-promo-style';
        s.textContent = [
            '.wp-fond{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:rgba(10,14,45,0);backdrop-filter:blur(0);-webkit-backdrop-filter:blur(0);transition:background .45s ease,backdrop-filter .45s ease}',
            '.wp-fond.ouvert{background:rgba(10,14,45,.66);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
            '.wp-boite{position:relative;width:min(860px,100%);max-height:calc(100vh - 40px);overflow:auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);border-radius:26px;background:#fff;box-shadow:0 40px 90px rgba(0,0,0,.45);opacity:0;transform:translateY(60px) scale(.9);transition:opacity .5s ease,transform .7s cubic-bezier(.18,1.25,.4,1)}',
            '.wp-fond.ouvert .wp-boite{opacity:1;transform:none}',
            '.wp-fond.ferme .wp-boite{opacity:0;transform:translateY(30px) scale(.96);transition:opacity .3s ease,transform .35s ease}',
            '.wp-fermer{position:absolute;top:14px;right:14px;z-index:3;width:40px;height:40px;border-radius:50%;border:0;cursor:pointer;background:rgba(21,27,84,.08);color:#151B54;font-size:26px;line-height:1;transition:background .2s,transform .2s}',
            '.wp-fermer:hover{background:#FAAA03;transform:rotate(90deg)}',
            '.wp-visuel{position:relative;min-height:360px;overflow:hidden;background:radial-gradient(circle at 80% 15%,rgba(250,170,3,.35),transparent 45%),linear-gradient(140deg,#1B2362,#151B54)}',
            '.wp-visuel::before{content:"";position:absolute;inset:0;opacity:.18;background-image:radial-gradient(#fff 1.3px,transparent 1.5px);background-size:38px 38px;animation:wp-neige 18s linear infinite}',
            '@keyframes wp-neige{to{background-position:0 380px}}',
            '.wp-visuel img{position:absolute;width:62%;left:19%;top:16%;filter:drop-shadow(0 20px 30px rgba(0,0,0,.4));opacity:0;transform:translateY(40px) rotate(0);transition:opacity .6s ease,transform .9s cubic-bezier(.18,1.2,.4,1);transition-delay:calc(.35s + var(--i) * .14s)}',
            '.wp-fond.ouvert .wp-visuel img{opacity:1}',
            '.wp-fond.ouvert .wp-visuel img:nth-child(1){transform:translate(-30%,-4%) rotate(-10deg)}',
            '.wp-fond.ouvert .wp-visuel img:nth-child(2){transform:translate(30%,-8%) rotate(9deg)}',
            '.wp-fond.ouvert .wp-visuel img:nth-child(3){transform:translate(0,16%);z-index:2}',
            '.wp-fond.ouvert .wp-visuel.n1 img{transform:none;width:80%;left:10%;top:10%}',
            '.wp-fond.ouvert .wp-visuel.n2 img:nth-child(2){transform:translate(26%,10%) rotate(8deg)}',
            '.wp-ruban{position:absolute;top:22px;left:-38px;z-index:3;width:160px;padding:7px 0;text-align:center;transform:rotate(-38deg);background:#FAAA03;color:#151B54;font-weight:800;font-size:.8rem;letter-spacing:.18em;box-shadow:0 6px 16px rgba(0,0,0,.25)}',
            '.wp-texte{padding:44px 40px 36px;display:flex;flex-direction:column;justify-content:center;color:#343a40}',
            '.wp-sur{align-self:flex-start;display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:999px;background:rgba(250,170,3,.16);color:#a86e00;font-weight:700;font-size:.8rem;letter-spacing:.05em;text-transform:uppercase;margin-bottom:14px}',
            '.wp-titre{font-size:1.75rem;line-height:1.18;color:#151B54;font-weight:800;margin:0 0 12px}',
            '.wp-message{font-size:1rem;line-height:1.65;color:#5b6078;margin:0 0 14px}',
            '.wp-urgence{display:flex;align-items:center;gap:8px;font-size:.92rem;color:#151B54;margin:0 0 20px}',
            '.wp-urgence i{color:#e07b00;font-size:1.05rem;animation:wp-sonne 1.6s ease-in-out infinite}',
            '@keyframes wp-sonne{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(-14deg)}20%,40%{transform:rotate(14deg)}}',
            '.wp-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}',
            '.wp-cta{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:10px;padding:15px 24px;border-radius:12px;background:#FAAA03;color:#151B54;font-weight:700;text-decoration:none;box-shadow:0 12px 26px rgba(250,170,3,.4);transition:transform .2s,box-shadow .2s}',
            '.wp-cta::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.65),transparent);transform:skewX(-20deg);animation:wp-reflet 2.8s ease-in-out infinite 1.2s}',
            '@keyframes wp-reflet{0%{left:-60%}45%,100%{left:130%}}',
            '.wp-cta:hover{transform:translateY(-2px);box-shadow:0 16px 32px rgba(250,170,3,.5);color:#151B54}',
            '.wp-cta i{transition:transform .2s}.wp-cta:hover i{transform:translateX(4px)}',
            '.wp-plus-tard{border:0;background:none;color:#7b8099;font:inherit;font-size:.92rem;cursor:pointer;text-decoration:underline;text-underline-offset:3px;padding:8px 4px}',
            '.wp-plus-tard:hover{color:#151B54}',
            '@media (max-width:700px){.wp-fond{padding:14px;align-items:end}.wp-boite{grid-template-columns:minmax(0,1fr);border-radius:22px;max-height:calc(100vh - 28px)}.wp-visuel{min-height:210px}.wp-visuel img{width:46%;left:27%;top:12%}.wp-texte{padding:24px 22px 24px}.wp-titre{font-size:1.4rem}.wp-message{font-size:.94rem}.wp-actions{flex-direction:column;align-items:stretch}.wp-cta{justify-content:center;text-align:center}.wp-fermer{background:rgba(255,255,255,.9)}}',
            '@media (prefers-reduced-motion:reduce){.wp-boite,.wp-visuel img{transition:opacity .2s ease!important}.wp-visuel::before,.wp-cta::after,.wp-urgence i{animation:none}}'
        ].join('\n');
        document.head.appendChild(s);
    }
})();
