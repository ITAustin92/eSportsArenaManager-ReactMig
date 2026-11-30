import { act } from 'react'
import { api } from '../../servicios/api'
import { clicEn, enviar, escribir, prepararDOM } from '../../pruebas/dom'
import FormEquipo from './FormEquipo'

describe('FormEquipo: edición', () => {
	let dom, guardar
	const capitan = { userId: 7 }
	const integrante = { usuarioId: 9, nombre: 'Sofía', nickname: 'sofia', estado: 'ACTIVO' }
	const foto = 'data:image/png;base64,AA=='
	const inicial = {
		nombre: 'Los Tigres',
		juegoPrincipalId: '3',
		estado: 'ACTIVO',
		photo: foto,
		miembros: [
			{ usuarioId: 7, rolDentroEquipo: 'Capitán' },
			{ usuarioId: 9, rolDentroEquipo: 'Titular' },
		],
	}

	beforeEach(() => {
		dom = prepararDOM()
		guardar = jasmine.createSpy('guardar equipo').and.resolveTo(undefined)
		dom.renderizar(
			<FormEquipo
				inicial={inicial}
				capitan={capitan}
				usuarios={[integrante]}
				juegos={[{ juegoId: 3, nombre: 'Valorant' }]}
				onGuardar={guardar}
			/>,
		)
	})
	afterEach(() => dom.limpiar())

	const campo = (selector) => dom.contenedor.querySelector(selector)
	const boton = (texto) =>
		[...dom.contenedor.querySelectorAll('button')].find(
			(elemento) => elemento.textContent === texto,
		)

	it('permite quitar a un integrante y conserva al capitán en lo que se guarda', async () => {
		expect(dom.contenedor.querySelectorAll('li button').length).toBe(1)
		clicEn(boton('Quitar'))
		await act(async () => enviar(campo('form')))

		expect(guardar).toHaveBeenCalledOnceWith(
			jasmine.objectContaining({
				capitanId: 7,
				miembros: [{ usuarioId: 7, rolDentroEquipo: 'Capitán' }],
			}),
		)
	})

	it('impide agregar nuevamente a un integrante', async () => {
		spyOn(api, 'get').and.resolveTo(integrante)
		escribir(campo('#equipo-nickname'), integrante.nickname)
		await act(async () => clicEn(boton('Agregar')))

		expect(dom.contenedor.textContent).toContain('Ese jugador ya está en el equipo.')
		expect(dom.contenedor.querySelectorAll('li').length).toBe(2)
	})

	it('rechaza una foto demasiado grande y conserva la anterior', async () => {
		const entrada = campo('#equipo-foto')
		const archivos = new DataTransfer()
		archivos.items.add(
			new File([new Uint8Array(256 * 1024 + 1)], 'foto.png', { type: 'image/png' }),
		)
		entrada.files = archivos.files
		act(() => entrada.dispatchEvent(new Event('change', { bubbles: true })))

		expect(dom.contenedor.textContent).toContain('La foto no puede superar 256 KB.')
		expect(campo('img').getAttribute('src')).toBe(foto)
		await act(async () => enviar(campo('form')))
		expect(guardar).toHaveBeenCalledOnceWith(jasmine.objectContaining({ photo: foto }))
	})

	it('envía la foto vacía cuando el jugador decide quitarla', async () => {
		clicEn(boton('Quitar foto'))
		expect(campo('img')).toBeNull()
		await act(async () => enviar(campo('form')))

		expect(guardar).toHaveBeenCalledOnceWith(jasmine.objectContaining({ photo: '' }))
	})
})
