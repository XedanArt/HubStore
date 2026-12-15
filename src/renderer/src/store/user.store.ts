import { create } from "zustand"
import type { Role } from "../../../shared/ipc"
import { UserService } from "../services/user.service"

export type ManagedUser = {
  id: number
  username: string
  role: Role
}

type UserState = {
  users: ManagedUser[]
  loadUsers: () => Promise<void>
  createUser: (payload: { username: string; password: string; role: Role }) => Promise<void>
  deleteUser: (id: number) => Promise<void>
}

export const useUserStore = create<UserState>((set) => ({
  users: [],

  loadUsers: async () => {
    const list = await UserService.getAll()
    set({ users: [...list] })
  },

  createUser: async (payload) => {
    await UserService.create(payload)
    const list = await UserService.getAll()
    set({ users: [...list] })
  },

  deleteUser: async (id) => {
    await UserService.delete(id)
    const list = await UserService.getAll()
    set({ users: [...list] })
  },
}))