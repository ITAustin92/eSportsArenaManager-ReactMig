import { act } from 'react'
import { api } from '../../servicios/api'
import { clicEn, enviar, escribir, prepararDOM } from '../../pruebas/dom'
import { AuthContext } from '../auth/AuthContext'
import MisEquipos from './MisEquipos'

describe('MisEquipos: gestión de un equipo existente', () => {
	let dom, get
	const equipo = {
		equipoId: 4,
		capitanId: 7,
		juegoPrincipalId: 3,
		nombre: 'Los Tigres',
		estado: 'ACTIVO',
		revision: 12,
		photo: '/favicon.svg',
		miembros: [
			{ usuarioId: 7, rolDentroEquipo: 'Capitán' },
			{ usuarioId: 9, rolDentroEquipo: 'Titular' },
		],
	}

	beforeEach(() => {
		dom = prepararDOM()
		get = spyOn(api, 'get')
		get.withArgs('/api/v1/teams').and.resolveTo([equipo])
		get.withArgs('/api/v1/games').and.resolveTo([{ juegoId: 3, nombre: 'Valorant' }])
		get.withArgs('/api/v1/users').and.resolveTo([])
		spyOn(window, 'confirm').and.returnValue(true)
	})
	afterEach(() => dom.limpiar())

	function montar(userId) {
		return act(async () =>
			dom.renderizar(
				<AuthContext.Provider value={{ usuario: { userId } }}>
					<MisEquipos />
				</AuthContext.Provider>,
			),
		)
	}

	const boton = (texto) =>
		[...dom.contenedor.querySelectorAll('article button')].find(
			(elemento) => elemento.textContent === texto,
		)

	it('muestra la foto y permite al integrante salir sin darle la opción de eliminar el equipo', async () => {
		const eliminar = spyOn(api, 'delete').and.resolveTo(undefined)
		await montar(9)
		const foto = dom.contenedor.querySelector('img[alt="Foto de Los Tigres"]')
		expect(foto.getAttribute('src')).toBe(equipo.photo)
		expect(boton('Eliminar equipo')).toBeUndefined()
		get.withArgs('/api/v1/teams').and.resolveTo([{ ...equipo, miembros: [equipo.miembros[0]] }])
		await act(async () => clicEn(boton('Salir del equipo')))

		expect(eliminar).toHaveBeenCalledOnceWith('/api/v1/teams/4/membership')
		expect(dom.contenedor.textContent).toContain('Saliste del equipo.')
		expect(dom.contenedor.querySelector('article')).toBeNull()
	})

	it('usa el archivo del equipo al eliminarlo y muestra el error si la API lo rechaza', async () => {
		const eliminar = spyOn(api, 'delete').and.rejectWith(new Error('El equipo tiene pendientes.'))
		await montar(7)
		await act(async () => clicEn(boton('Eliminar equipo')))

		expect(eliminar).toHaveBeenCalledOnceWith('/api/v1/teams/4/archive')
		expect(dom.contenedor.textContent).toContain('El equipo tiene pendientes.')
		expect(dom.contenedor.textContent).toContain(equipo.nombre)
	})

	it('envía la revisión del equipo al actualizarlo', async () => {
		const put = spyOn(api, 'put').and.resolveTo({})
		await montar(7)
		clicEn(boton('Editar'))
		escribir(dom.contenedor.querySelector('#equipo-nombre'), 'Los Tigres FC')
		await act(async () => enviar(dom.contenedor.querySelector('form')))

		expect(put).toHaveBeenCalledOnceWith(
			'/api/v1/teams/4',
			jasmine.objectContaining({ nombre: 'Los Tigres FC', expectedRevision: 12 }),
		)
	})
})
