import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./client', () => ({
  default: { post: vi.fn(), get: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import apiClient from './client'
import {
  uploadPeladaImage,
  searchUsers,
  getPeladaAttendance,
  getPeladaSeasons,
  getPeladaSeasonSummary,
  selectLancesHighlightPhoto,
  setMensalista,
  setAdmins,
  setMensalistas,
  setPlayersStars,
  removePlayers,
  removePeladaImage,
  transferPelada,
} from './peladas'

const mockPost = vi.mocked(apiClient.post)

beforeEach(() => {
  mockPost.mockReset()
  mockPost.mockResolvedValue({ data: {} })
})

describe('uploadPeladaImage', () => {
  it('sends FormData to the correct URL', async () => {
    const file = new File(['bytes'], 'cover.jpg', { type: 'image/jpeg' })
    await uploadPeladaImage(1, file)

    expect(mockPost).toHaveBeenCalledOnce()
    const [url, body] = mockPost.mock.calls[0]
    expect(url).toBe('/api/v1/peladas/1/image')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
  })

  it('does not pass an explicit Content-Type header', async () => {
    const file = new File(['bytes'], 'cover.jpg', { type: 'image/jpeg' })
    await uploadPeladaImage(1, file)

    const config = mockPost.mock.calls[0][2] as Record<string, unknown> | undefined
    expect(config?.headers).toBeUndefined()
  })
})

describe('searchUsers', () => {
  it('sends the query as a param', async () => {
    const mockGet = vi.mocked(apiClient.get)
    mockGet.mockResolvedValue({ data: [] })

    await searchUsers('leal')

    expect(mockGet).toHaveBeenCalledWith('/api/v1/users/search', { params: { q: 'leal' } })
  })
})

describe('getPeladaAttendance', () => {
  it('requests the pelada attendance ranking', async () => {
    const mockGet = vi.mocked(apiClient.get)
    mockGet.mockResolvedValue({ data: { totalSessions: 0, rows: [] } })

    await getPeladaAttendance(7, 23)
    await getPeladaAttendance(7, 0)

    expect(mockGet).toHaveBeenCalledWith('/api/v1/peladas/7/attendance', { params: { seasonId: 23 } })
    expect(mockGet).toHaveBeenCalledWith('/api/v1/peladas/7/attendance', { params: { seasonId: 0 } })
  })
})

describe("getPeladaSeasons", () => {
  it("validates the paged catalog and preserves its default", async () => {
    const season = { id: 9, startsOn: "2026-01-01", endsOn: "2026-10-30" }
    const catalog = { defaultSeason: season, interseason: true, seasons: [], hasMore: false }
    const mockGet = vi.mocked(apiClient.get)
    mockGet.mockResolvedValueOnce({ data: catalog })
    await expect(getPeladaSeasons(7, 1)).resolves.toEqual(catalog)
    expect(mockGet).toHaveBeenCalledWith("/api/v1/peladas/7/seasons", { params: { page: 1 } })

    mockGet.mockResolvedValueOnce({ data: { ...catalog, defaultSeason: { ...season, startsOn: "2026-02-30" } } })
    await expect(getPeladaSeasons(7)).rejects.toThrow()
  })
})

describe("getPeladaSeasonSummary", () => {
  it("reads the scoped summary, preserving ties and anonymized winners", async () => {
    const mockGet = vi.mocked(apiClient.get)
    const summary = {
      seasonId: 9, startsOn: "2026-01-01", endsOn: "2026-12-31", publishedAt: null, title: null, cover: null, sessions: 2, matches: 2, goals: 0,
      goalRecords: [{ month: "2026-01", count: 0 }, { month: "2026-02", count: 0 }],
      playerRecords: [],
      awards: [{
        type: "ARTILHEIRO",
        winners: [
          { userId: null, username: "Jogador removido", count: 2, attendancePercentage: null, profileImage: null, photo: null, photoUnavailable: false },
          {
            userId: 2, username: "João Silva", count: 2, attendancePercentage: null, profileImage: "profile.png",
            photo: { image: "gallery.png", x: 25, y: 75, zoom: 140 }, photoUnavailable: false,
          },
        ],
      }],
    }
    mockGet.mockResolvedValueOnce({ status: 200, data: summary })
    await expect(getPeladaSeasonSummary(7, 9)).resolves.toEqual(summary)
    expect(mockGet).toHaveBeenLastCalledWith("/api/v1/peladas/7/seasons/9/summary")

    mockGet.mockResolvedValueOnce({ status: 204 })
    await expect(getPeladaSeasonSummary(7, 9)).resolves.toBeNull()

    mockGet.mockResolvedValueOnce({ status: 200, data: { ...summary, goalRecords: [{ month: "2026-13", count: 2 }] } })
    await expect(getPeladaSeasonSummary(7, 9)).rejects.toThrow()
  })
})

describe("selectLancesHighlightPhoto", () => {
  it("scopes the selected crop or automatic reset to the season, award and winner", async () => {
    const put = vi.mocked(apiClient.put)
    const values = { awardType: "PUSKAS", userId: 5, dailyId: 12, image: "gallery.png", x: 25, y: 80, zoom: 140 } as const
    await selectLancesHighlightPhoto(7, 9, values)
    expect(put).toHaveBeenLastCalledWith("/api/v1/peladas/7/seasons/9/highlight-photo", values)
    const automatic = { ...values, dailyId: null, image: null, x: 50, y: 50, zoom: 100 }
    await selectLancesHighlightPhoto(7, 9, automatic)
    expect(put).toHaveBeenLastCalledWith("/api/v1/peladas/7/seasons/9/highlight-photo", automatic)
    await expect(selectLancesHighlightPhoto(7, 9, { ...values, image: null })).rejects.toThrow()
    await expect(selectLancesHighlightPhoto(7, 9, { ...values, zoom: 301 })).rejects.toThrow()
  })
})

describe('setMensalista', () => {
  it('puts the flag on the member route and returns the member', async () => {
    const mockPut = vi.mocked(apiClient.put)
    const member = { id: 2, isMensalista: true }
    mockPut.mockResolvedValue({ data: member })

    await expect(setMensalista(1, 2, true)).resolves.toEqual(member)
    expect(mockPut).toHaveBeenCalledWith('/api/v1/peladas/1/players/2/mensalista', { isMensalista: true })
  })
})

describe('bulk member actions', () => {
  it('put the ids and the value on the pelada routes and return the members', async () => {
    const mockPut = vi.mocked(apiClient.put)
    const members = [{ id: 2 }, { id: 3 }]
    mockPut.mockResolvedValue({ data: members })

    await expect(setAdmins(1, [2, 3], true)).resolves.toEqual(members)
    expect(mockPut).toHaveBeenLastCalledWith('/api/v1/peladas/1/players/admin', { userIds: [2, 3], isAdmin: true })

    await expect(setMensalistas(1, [2, 3], false)).resolves.toEqual(members)
    expect(mockPut).toHaveBeenLastCalledWith('/api/v1/peladas/1/players/mensalista', { userIds: [2, 3], isMensalista: false })

    await expect(setPlayersStars(1, [2, 3], 4)).resolves.toEqual(members)
    expect(mockPut).toHaveBeenLastCalledWith('/api/v1/peladas/1/players/stars', { userIds: [2, 3], stars: 4 })
  })

  it('removes with a POST carrying the ids', async () => {
    await removePlayers(1, [2, 3])

    expect(mockPost).toHaveBeenCalledWith('/api/v1/peladas/1/players/remove', { userIds: [2, 3] })
  })
})

describe('removePeladaImage', () => {
  it('deletes the pelada image', async () => {
    const mockDelete = vi.mocked(apiClient.delete)
    mockDelete.mockResolvedValue({ data: { id: 1, image: null } })

    const result = await removePeladaImage(1)

    expect(mockDelete).toHaveBeenCalledWith('/api/v1/peladas/1/image')
    expect(result).toEqual({ id: 1, image: null })
  })
})

describe('transferPelada', () => {
  it('sends the new creator id', async () => {
    const mockPut = vi.mocked(apiClient.put)
    mockPut.mockResolvedValue({ data: { id: 1 } })

    await transferPelada(1, 7)

    expect(mockPut).toHaveBeenCalledWith('/api/v1/peladas/1/creator', { userId: 7 })
  })
})
