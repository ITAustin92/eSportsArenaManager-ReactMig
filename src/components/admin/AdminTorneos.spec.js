import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../../servicios/api'
import { clicEn, enviar, escribir, prepararDOM } from '../../pruebas/dom'
import AdminTorneos from './AdminTorneos'

describe('AdminTorneos', () => {
	let dom, get
	const torneo = {
		tournamentId: 7,
		name: 'Copa de prueba',
		gameId: 3,
		organizerId: 2,
		startDate: '2099-01-01',
		endDate: '2099-01-02',
		state: 'CANCELLED',
		hasBanner: true,
	}

	beforeEach(() => {
		dom = prepararDOM()
		get = spyOn(api, 'get')
		get.withArgs('/api/v1/tournaments').and.resolveTo([torneo])
		get.withArgs('/api/v1/games').and.resolveTo([{ juegoId: 3, nombre: 'Valorant' }])
		get
			.withArgs('/api/v1/users')
			.and.resolveTo([{ usuarioId: 2, estado: 'ACTIVO', rol: 'ADMIN', nickname: 'admin' }])
	})
	afterEach(() => dom.limpiar())

	function montar() {
		return act(async () =>
			dom.renderizar(
				<MemoryRouter>
					<AdminTorneos />
				</MemoryRouter>,
			),
		)
	}

	const campo = (selector) => dom.contenedor.querySelector(selector)
	const boton = (texto) =>
		[...dom.contenedor.querySelectorAll('button')].find(
			(elemento) => elemento.textContent === texto,
		)

	it('conserva el cierre manual al desmarcar la opción y lo omite al guardar con cierre automático', async () => {
		const put = spyOn(api, 'put').and.resolveTo({})
		await montar()
		clicEn(boton('Editar'))
		const manual = campo('#torneo-cierre')
		const automatico = campo('#torneo-cierre-anterior')
		escribir(manual, '2098-12-31T18:00')
		clicEn(automatico)
		expect(manual.disabled).toBeTrue()
		expect(manual.value).toBe('')
		clicEn(automatico)
		expect(manual.disabled).toBeFalse()
		expect(manual.value).toBe('2098-12-31T18:00')
		clicEn(automatico)
		await act(async () => enviar(campo('form')))

		expect(put).toHaveBeenCalledOnceWith(
			'/api/v1/tournaments/7',
			jasmine.objectContaining({ closePreviousDay: true, registrationDeadline: null }),
		)
	})

	it('envía el cierre manual como un instante ISO', async () => {
		const put = spyOn(api, 'put').and.resolveTo({})
		await montar()
		clicEn(boton('Editar'))
		const cierre = '2098-12-31T18:00'
		escribir(campo('#torneo-cierre'), cierre)
		await act(async () => enviar(campo('form')))

		expect(put).toHaveBeenCalledOnceWith(
			'/api/v1/tournaments/7',
			jasmine.objectContaining({
				closePreviousDay: false,
				registrationDeadline: new Date(cierre).toISOString(),
			}),
		)
	})

	it('envía la instrucción de quitar el banner personalizado', async () => {
		const put = spyOn(api, 'put').and.resolveTo({})
		await montar()
		clicEn(boton('Editar'))
		const selector = 'img[alt="Vista previa del banner"]'
		expect(campo(selector).src).toMatch(/\/api\/v1\/tournaments\/7\/banner$/)
		clicEn(boton('Quitar banner personalizado'))
		expect(campo(selector)).toBeNull()
		await act(async () => enviar(campo('form')))

		expect(put).toHaveBeenCalledOnceWith(
			'/api/v1/tournaments/7',
			jasmine.objectContaining({ banner: '' }),
		)
	})

	it('archiva un torneo cancelado solo después de confirmar', async () => {
		const confirmar = spyOn(window, 'confirm').and.returnValue(false)
		const eliminar = spyOn(api, 'delete').and.resolveTo(undefined)
		await montar()
		clicEn(boton('Eliminar'))
		expect(eliminar).not.toHaveBeenCalled()

		confirmar.and.returnValue(true)
		get.withArgs('/api/v1/tournaments').and.resolveTo([])
		await act(async () => clicEn(boton('Eliminar')))
		expect(eliminar).toHaveBeenCalledOnceWith('/api/v1/tournaments/7/archive')
		expect(dom.contenedor.textContent).toContain('Torneo eliminado.')
		expect(dom.contenedor.textContent).not.toContain(torneo.name)
	})
})
