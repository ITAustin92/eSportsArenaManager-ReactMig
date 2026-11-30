import { act } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { AuthContext } from '../auth/AuthContext'
import { api } from '../../servicios/api'
import { clicEn, prepararDOM } from '../../pruebas/dom'
import Navegacion from './Navegacion'

function RutaActual() {
	const { pathname } = useLocation()
	return <output>{pathname}</output>
}

describe('Navegacion', () => {
	let dom
	let cerrarSesion
	let get

	beforeEach(() => {
		dom = prepararDOM()
		cerrarSesion = jasmine.createSpy('cerrar sesión')
		get = spyOn(api, 'get').and.resolveTo({})
	})
	afterEach(() => dom.limpiar())

	function montar(rol, ruta) {
		const usuario = rol === 'visitante' ? null : { userId: 7, nombre: 'Ana Pérez' }
		return act(async () =>
			dom.renderizar(
				<AuthContext.Provider value={{ rol, usuario, cerrarSesion }}>
					<MemoryRouter initialEntries={[ruta]}>
						<Navegacion />
						<RutaActual />
					</MemoryRouter>
				</AuthContext.Provider>,
			),
		)
	}

	const roles = [
		['visitante', '/torneos'],
		['JUGADOR', '/equipos'],
		['ORGANIZADOR', '/gestion/torneos'],
		['ADMIN', '/admin'],
	]

	for (const [rol, ruta] of roles) {
		it('lleva a Inicio al pulsar el logo como ' + rol, async () => {
			await montar(rol, ruta)
			clicEn(dom.contenedor.querySelector('a[aria-label="eSports Arena Manager"]'))
			expect(dom.contenedor.querySelector('output').textContent).toBe('/')
		})
	}

	it('abre Mi perfil al pulsar la foto del jugador', async () => {
		get.and.resolveTo({ avatar: '/favicon.svg' })
		await montar('JUGADOR', '/equipos')
		expect(get).toHaveBeenCalledOnceWith('/api/v1/users/7')
		const enlaces = dom.contenedor.querySelectorAll('a[href="/perfil"]')
		expect(enlaces.length).toBe(1)
		const foto = enlaces[0].querySelector('img')
		expect(foto.getAttribute('src')).toBe('/favicon.svg')
		clicEn(foto)
		expect(dom.contenedor.querySelector('output').textContent).toBe('/perfil')
		expect(enlaces[0].getAttribute('aria-current')).toBe('page')
	})

	it('conserva el acceso a Mi perfil si la foto no está disponible', async () => {
		get.and.rejectWith(new Error('No disponible'))
		await montar('JUGADOR', '/equipos')
		const enlace = dom.contenedor.querySelector('a[href="/perfil"]')
		const avatar = enlace.querySelector('[aria-hidden="true"]')
		expect(avatar.textContent).toBe('AP')
		clicEn(avatar)
		expect(dom.contenedor.querySelector('output').textContent).toBe('/perfil')
	})

	it('cierra la sesión y vuelve a la pantalla de ingreso', async () => {
		await montar('ADMIN', '/admin')
		clicEn(dom.contenedor.querySelector('nav button'))
		expect(cerrarSesion).toHaveBeenCalledTimes(1)
		expect(dom.contenedor.querySelector('output').textContent).toBe('/login')
	})
})
