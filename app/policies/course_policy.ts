import User from '#models/user'
import type Course from '#models/course'

import { BasePolicy } from '@adonisjs/bouncer'
import { RolesEnum } from '../enums/role_enums.ts'

export default class CoursePolicy extends BasePolicy {
  private async getRole(user: User): Promise<RolesEnum | undefined> {
    if (!user.$preloaded.role) {
      await user.load((loader) => {
        loader.load('role', () => {})
      })
    }
    return user.role?.name
  }

  async viewAll(_user: User): Promise<boolean> {
    return true
  }

  async view(user: User, course: Course): Promise<boolean> {
    if (course.isPublished) {
      return true
    }

    if (course.authorId === user.id) {
      return true
    }
    const role = await this.getRole(user)

    if (role === RolesEnum.ADMIN) {
      return true
    }

    if (role === RolesEnum.MODERATOR) {
      const author = await User.query().where('id', course.authorId).preload('role').first()

      return author?.role?.name === RolesEnum.USER
    }
    return false
  }

  async edit(user: User, course: Course): Promise<boolean> {
    const role = await this.getRole(user)
    if (role === RolesEnum.ADMIN) {
      return true
    }
    if (course.authorId === user.id) {
      return true
    }

    if (role === RolesEnum.MODERATOR) {
      const author = await User.query().where('id', course.authorId).preload('role').first()
      return author?.role?.name === RolesEnum.USER
    }
    return false
  }

  async delete(user: User, course: Course): Promise<boolean> {
    const role = await this.getRole(user)
    return role === RolesEnum.ADMIN || course.authorId === user.id
  }
}
