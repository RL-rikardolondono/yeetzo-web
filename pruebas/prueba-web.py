# Prueba de la web conectada: entra, publica un video real, interactúa y recorre las pantallas
from playwright.sync_api import sync_playwright
import sys
errores, fallas = [], []
def paso(pg, nombre, fn):
    try: fn()
    except Exception as e: fallas.append(nombre); print('FALLA', nombre, ' | '.join(str(e).splitlines()[:3])); pg.screenshot(path='/tmp/falla-' + nombre.replace(' ', '_') + '.png'); pg.mouse.click(5, 5)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': 400, 'height': 820}, permissions=['camera', 'microphone'])
    pg = ctx.new_page(); pg.set_default_timeout(6000)
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.goto('http://localhost:8080/'); pg.wait_for_selector('#espera.no', state='attached', timeout=20000)
    # entrar
    paso(pg, 'entrada visible', lambda: pg.wait_for_selector('#entrada.on', timeout=5000))
    def entrar(correo):
        pg.fill('#eCorreo', correo); pg.fill('#eClave', 'clave-mala'); pg.click('#fEntrar button')
        pg.wait_for_function("document.querySelector('#eMsg').textContent.length>0", timeout=5000)
        pg.fill('#eClave', 'clave-buena-123'); pg.click('#fEntrar button')
        pg.wait_for_selector('#entrada:not(.on)', state='attached', timeout=8000); pg.wait_for_timeout(400)
    paso(pg, 'entrar', lambda: entrar('w1@x.co'))
    # publicar video desde archivo
    def publicar(texto):
        pg.click('#nav [data-v="crear"]')
        pg.set_input_files('#archivo', '/tmp/prueba.mp4')
        pg.wait_for_selector('#vista', timeout=5000)
        pg.click('[data-fil="grayscale(1)"]'); pg.fill('#cTxt', 'Hola'); pg.press('#cTxt', 'Tab')
        pg.fill('#texto', texto); pg.click('[data-s="s2"]')
        pg.click('#publicar'); pg.wait_for_selector('#feed.on .clip', timeout=15000)
    paso(pg, 'publicar', lambda: publicar('Mi primer video #baile'))
    paso(pg, 'video en el feed', lambda: pg.wait_for_function("document.querySelector('#feed .clip video') && document.querySelector('#feed .clip video').src.includes('/medios/')", timeout=5000))
    # grabar con la cámara
    def grabar():
        pg.click('#nav [data-v="crear"]'); pg.click('#abrirCam'); pg.wait_for_selector('#camara.on')
        pg.wait_for_timeout(800); pg.click('#camRec'); pg.wait_for_timeout(1500); pg.click('#camRec')
        pg.wait_for_selector('#vista', timeout=8000)
        pg.fill('#texto', 'Grabado con la cámara'); pg.click('#publicar'); pg.wait_for_selector('#feed.on .clip', timeout=15000)
    paso(pg, 'grabar con cámara', grabar)
    # perfil propio
    def perfil():
        pg.click('#nav [data-v="perfil"]'); pg.wait_for_selector('#perfil .tile', timeout=8000)
        assert pg.locator('#perfil .tile').count() == 2, 'deben verse 2 videos'
    paso(pg, 'perfil propio', perfil)
    paso(pg, 'estudio', lambda: (pg.click('[data-studio]'), pg.wait_for_selector('#extra .bars'), pg.click('#extra [data-back]')))
    paso(pg, 'editar perfil', lambda: (pg.click('[data-edit]'), pg.fill('#eB', 'Bio de prueba'), pg.click('#fEd button'), pg.wait_for_function("document.querySelector('#perfil').textContent.includes('Bio de prueba')", timeout=5000)))
    paso(pg, 'config', lambda: (pg.click('[data-cfg]'), pg.select_option('#cfCom', 'amigos'), pg.wait_for_timeout(500), pg.click('#extra [data-back]')))
    # otra persona: sigue, comenta, regala
    def otra():
        pg.click('[data-cfg]'); pg.click('[data-salir]'); pg.wait_for_timeout(500)
        pg.click('#nav [data-v="perfil"]'); pg.wait_for_selector('#entrada.on'); entrar('w2@x.co')
        pg.click('#nav [data-v="feed"]'); pg.wait_for_selector('#feed .clip')
    paso(pg, 'segunda persona', otra)
    clip = '#feed .clip >> nth=0'
    paso(pg, 'me gusta', lambda: (pg.click(clip + ' >> [data-a="like"]'), pg.wait_for_selector('#feed .clip >> nth=0 >> [data-a="like"].liked', timeout=5000)))
    paso(pg, 'seguir', lambda: (pg.click(clip + ' >> [data-a="seguir"]'), pg.wait_for_timeout(600)))
    def comentar():
        pg.click(clip + ' >> [data-a="com"]'); pg.wait_for_selector('#sheet h3')
        if pg.locator('#tCom').count():
            pg.fill('#tCom', 'Muy bueno'); pg.click('#fCom button'); pg.wait_for_function("document.querySelector('#sheet').textContent.includes('Muy bueno')", timeout=5000)
        pg.mouse.click(5, 5)
    paso(pg, 'comentar', comentar)
    paso(pg, 'regalo', lambda: (pg.click(clip + ' >> [data-a="regalo"]'), pg.click('[data-g="2"]'), pg.click('#enviarRegalo'), pg.wait_for_timeout(700)))
    paso(pg, 'guardar', lambda: (pg.click(clip + ' >> [data-a="save"]'), pg.click('[data-col="Favoritos"]'), pg.wait_for_timeout(500)))
    paso(pg, 'compartir repost', lambda: (pg.click(clip + ' >> [data-a="share"]'), pg.click('[data-s="rep"]'), pg.wait_for_timeout(500)))
    paso(pg, 'opciones', lambda: (pg.click(clip, button='right'), pg.wait_for_selector('#sheet [data-o="den"]'), pg.click('[data-o="den"]'), pg.click('[data-den="Otro"]'), pg.wait_for_timeout(400)))
    paso(pg, 'buscar', lambda: (pg.click('#btnBuscar'), pg.fill('#qBus', 'baile'), pg.press('#qBus', 'Enter'), pg.wait_for_selector('#buscar .tile', timeout=5000), pg.click('[data-bt="etiquetas"]'), pg.click('#buscar [data-tag]'), pg.wait_for_selector('#extra .tile')))
    paso(pg, 'perfil ajeno y mensaje', lambda: (pg.click('#nav [data-v="feed"]'), pg.click(clip + ' >> .u'), pg.wait_for_selector('#extra [data-dm]'), pg.click('[data-dm]'), pg.fill('#tChat', 'Hola'), pg.click('#fChat button'), pg.wait_for_selector('#extra .msg.yo')))
    paso(pg, 'tienda vender', lambda: (pg.click('#nav [data-v="tienda"]'), pg.wait_for_selector('[data-vender]'), pg.click('[data-vender]'), pg.fill('#vN', 'Gorra'), pg.fill('#vP', '35000'), pg.click('#fVen button'), pg.wait_for_selector('#tienda .pcard', timeout=6000)))
    paso(pg, 'carrito', lambda: (pg.click('#tienda .pcard'), pg.click('[data-addc]'), pg.click('[data-carrito]'), pg.wait_for_selector('#sheet [data-pagar]'), pg.mouse.click(5, 5)))
    paso(pg, 'historia', lambda: (pg.click('#nav [data-v="crear"]'), pg.click('[data-modo="historia"]'), pg.set_input_files('#archivo', '/tmp/prueba.mp4'), pg.click('#publicar'), pg.wait_for_selector('#histFila [data-story]', timeout=15000)))
    paso(pg, 'ver historia', lambda: (pg.click('#histFila [data-story]'), pg.wait_for_selector('#storyV.on'), pg.click('#svX')))
    paso(pg, 'live', lambda: (pg.click('#feedTabs [data-f="parati"]'), pg.click('#btnLive'), pg.click('[data-golive]'), pg.fill('#lvTit', 'Probando'), pg.click('#lvGo'), pg.wait_for_selector('#live.on'), pg.fill('#lvT', 'Hola en vivo'), pg.press('#lvT', 'Enter'), pg.wait_for_function("document.querySelector('#lvChat').textContent.includes('Hola en vivo')", timeout=6000), pg.click('[data-lx]')))
    paso(pg, 'bandeja', lambda: (pg.click('#nav [data-v="bandeja"]'), pg.wait_for_selector('#bC .urow, #bC .vacio', timeout=5000), pg.click('[data-bb="mensajes"]'), pg.wait_for_selector('#bC [data-chat]', timeout=5000)))
    paso(pg, 'billetera', lambda: (pg.click('#nav [data-v="perfil"]'), pg.click('[data-wallet]'), pg.wait_for_selector('#sheet [data-rec]')))
    pg.mouse.click(5, 5)
    pg.click('#nav [data-v="feed"]'); pg.wait_for_timeout(600); pg.screenshot(path='/tmp/web-feed.png')
    b.close()
print('Fallas:', len(fallas)); print('Errores JS:', errores)
sys.exit(1 if fallas or errores else 0)
