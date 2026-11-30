import { imagenTorneo } from './torneos.js'

describe('Portada de torneo', () => {
	it('asigna a Rocket League su propia imagen', () => {
		expect(imagenTorneo({}, { nombre: 'Rocket League' })).toBe('/img/rocket.png')
	})

	it('omite la portada de un juego desconocido con League en el nombre', () => {
		expect(imagenTorneo({}, { nombre: 'Una liga distinta: League Two' })).toBeNull()
	})

	it('prioriza el banner del torneo sobre la portada del juego', () => {
		const url = imagenTorneo({ tournamentId: 42, hasBanner: true }, { nombre: 'Valorant' })
		expect(url.endsWith('/api/v1/tournaments/42/banner')).toBeTrue()
	})
})
