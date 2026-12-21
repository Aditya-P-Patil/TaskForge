import prisma from '../../config/database.js';

interface CreateUserData {
    name: string;
    email: string;
    passwordHash: string;
}

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    avatarUrl: true,
    createdAt: true
} as const;

export const findUserByEmail = async (
    email: string
) => {
    return prisma.user.findUnique({
        where: { email }
    });
};

export const findUserById = async (
    id: string
) => {
    return prisma.user.findUnique({
        where: { id },
        select: publicUserSelect
    });
};

export const createUser = async (
    data: CreateUserData
) => {
    return prisma.user.create({
        data,
        select: publicUserSelect
    });
};