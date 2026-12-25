"""Parcours complet dans Chrome, avec le vrai calcul des rappels (tests/Banc.java). Usage : interface.py dossier_captures"""
import sys, json, datetime
from playwright.sync_api import sync_playwright
D = sys.argv[1]
PONT = """(()=>{const N={},L=window.JOURNAL=[];
for(const f of ['load','save','day','next','message','done','skip','later'])N[f]=(...a)=>{const x=new XMLHttpRequest();x.open('POST','/n/'+f,false);x.send(JSON.stringify([Date.now(),...a]));if(x.status!=200)throw Error(f);return f=='save'?true:x.responseText};
for(const f of ['askNotifs','askBattery','sounds','test','pick','dial','sms','whatsapp','share','bars'])N[f]=(...a)=>{L.push([f,...a])};
N.status=()=>JSON.stringify(window.ST||{notifs:true,batterie:true});N.dark=()=>!!window.NUIT;window.Native=N})()"""
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport=dict(width=384, height=812), device_scale_factor=2, timezone_id='Africa/Kinshasa', locale='fr-FR')
    pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.add_init_script(PONT)
    pg.clock.install(time=datetime.datetime(2026, 12, 27, 5, 0, tzinfo=datetime.timezone.utc)); pg.goto('http://127.0.0.1:8123/')
    clic = lambda t, **k: pg.get_by_role('button', name=t, **k).first.click()
    onglet = lambda t: pg.locator('nav').get_by_role('button', name=t).click()
    def photo(n):
        pg.evaluate('document.fonts.ready'); pg.screenshot(path=f'{D}/{n}.png')
        assert pg.evaluate("document.querySelector('#page').scrollWidth<=innerWidth"), 'débordement ' + n
    etat = lambda: json.loads(pg.evaluate('Native.load()'))
    journal = lambda: pg.evaluate('JOURNAL.filter(x=>x[0]!="bars").pop()')
    clic('Mon amoureuse'); clic('Maman'); clic('Papa'); clic('Frère')
    pg.fill('#f-name', 'Jonas'); pg.fill('#f-tel', '0810000003'); clic('Enregistrer')
    photo('1-debut'); clic('Commencer'); photo('2-accueil')
    onglet('Proches'); photo('3-proches'); pg.locator('.fiche').first.click(); clic('Modifier')
    pg.fill('#f-tel', '0810000001'); photo('4-fiche'); clic('Enregistrer'); photo('5-personne')
    clic('Ajouter un rappel'); photo('6-heure-fixe'); clic('21:00') if pg.get_by_text('21:00').count() else clic('18:30')
    clic("L'app choisit"); photo('7-app-choisit'); clic('Je fixe'); pg.fill('#t-time', '20:15'); clic('Enregistrer')
    assert etat()['people'][0]['rules'][1]['time'] == '20:15'
    pg.evaluate('App.back()'); assert pg.evaluate('App.back()') is True; assert pg.evaluate('App.back()') is False
    clic('Écrire', exact=True); t1 = pg.input_value('#txt'); photo('8-ecrire'); clic('Une autre idée'); assert pg.input_value('#txt') != t1
    clic('Envoyer sur WhatsApp'); assert journal()[:2] == ['whatsapp', '0810000001']
    pg.clock.fast_forward(60000); pg.evaluate('App.resume()'); photo('9-retour'); clic("Oui, c'est envoyé")
    assert len(etat()['log']) == 1 and pg.locator('.li.fait').count() == 1; photo('10-fait')
    # Appel lancé depuis la notification de Maman, sans réponse
    m = etat()['people'][1]; pg.evaluate("e=>App.go('appeler',e)", dict(pid=m['id'], id=m['rules'][0]['id'], day='2026-12-27', kind='appeler'))
    assert pg.locator('#f-tel').count(), 'numéro demandé'
    pg.fill('#f-tel', '0810000002'); clic('Enregistrer')
    pg.evaluate("e=>App.go('appeler',e)", dict(pid=m['id'], id=m['rules'][0]['id'], day='2026-12-27', kind='appeler')); assert journal() == ['dial', '0810000002']
    pg.clock.fast_forward(60000); pg.evaluate('App.resume()'); clic('Pas de réponse'); assert len(etat()['snoozes']) == 1
    onglet('Messages'); photo('11-messages'); clic('Écrire le mien'); pg.fill('#m-t', 'Test <b> {nom}'); clic('Enregistrer'); assert pg.get_by_text('Test <b> Prénom').count()
    pg.evaluate("window.NUIT=1;App.theme()"); onglet("Aujourd'hui"); photo('12-nuit'); pg.locator('.li .m').first.click(); photo('13-menu'); clic('Changer l'); photo('14-regle-nuit'); pg.evaluate('App.back()')
    clic('Réglages'); photo('15-reglages'); pg.evaluate('App.back()')
    pg.evaluate("window.ST={notifs:false,batterie:false};window.NUIT=0"); onglet('Proches'); onglet("Aujourd'hui"); pg.set_viewport_size(dict(width=320, height=640)); photo('16-petit')
    onglet('Proches'); pg.locator('.fiche').last.click(); clic('Modifier'); clic('Retirer cette'); clic('Retirer', exact=True); assert len(etat()['people']) == 3
    assert not err, err
    print('Parcours réussi')
