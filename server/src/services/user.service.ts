import { createUser, getUserByEmail, getUserById } from "../modules/auth/user.repository.js";

export class UserService {

    static async getUserById(userId: string) {
          const user = await getUserById(userId);
            if (!user) {
                throw new Error('User not found');
            }
            return user;
    }

    static async getUserByEmail(email: string) {
        const user = await getUserByEmail(email);
        if (!user) {
            throw new Error('User not found');
        }
        return user;
    }

    static async createUser(user: any) {
        const newUser = await createUser(user);
        if (!newUser) {
            throw new Error('Failed to create user');
        }
        return newUser;
    }






}