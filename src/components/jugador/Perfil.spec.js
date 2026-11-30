import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../../servicios/api'
import { clicEn, prepararDOM } from '../../pruebas/dom'
import { AuthContext } from '../auth/AuthContext'
import Perfil from './Perfil'

describe('Perfil: eliminar cuenta propia', () => {
	let dom, confirmar, cerrarSesion, eliminar
	const usuario = { userId: 7, username: 'ana' }

	beforeEach(async () => {
		dom = prepararDOM()
		confirmar = spyOn(window, 'confirm').and.returnValue(true)
		cerrarSesion = jasmine.createSpy('cerrar sesión')
		eliminar = spyOn(api, 'delete').and.resolveTo(undefined)
		const get = spyOn(api, 'get').and.resolveTo([])
		get.withArgs('/api/v1/users/7').and.resolveTo({
			usuarioId: 7,
			nombre: 'Ana Pérez',
			nickname: 'ana',
			correo: 'ana@example.com',
		})
		const sesion = { emitido: 1700000000000, expira: 1700003600000 }
		await act(async () =>
			dom.renderizar(
				<MemoryRouter>
					<AuthContext.Provider value={{ usuario, sesion, rol: 'JUGADOR', cerrarSesion }}>
						<Perfil />
					</AuthContext.Provider>
				</MemoryRouter>,
			),
		)
	})
	afterEach(() => dom.limpiar())

	const botonEliminar = () =>
		[...dom.contenedor.querySelectorAll('button')].find(
			(boton) => boton.textContent === 'Eliminar mi cuenta',
		)

	it('omite la operación si el jugador cancela', () => {
		confirmar.and.returnValue(false)
		clicEn(botonEliminar())
		expect(eliminar).not.toHaveBeenCalled()
		expect(cerrarSesion).not.toHaveBeenCalled()
	})

	it('cierra la sesión una vez eliminada la cuenta', async () => {
		await act(async () => clicEn(botonEliminar()))
		expect(eliminar).toHaveBeenCalledOnceWith('/api/v1/auth/me')
		expect(cerrarSesion).toHaveBeenCalledTimes(1)
	})

	it('muestra el error de la API y conserva la sesión si la baja falla', async () => {
		eliminar.and.rejectWith(new Error('No se pudo eliminar la cuenta.'))
		await act(async () => clicEn(botonEliminar()))
		expect(dom.contenedor.textContent).toContain('No se pudo eliminar la cuenta.')
		expect(botonEliminar().disabled).toBeFalse()
		expect(cerrarSesion).not.toHaveBeenCalled()
	})
})
