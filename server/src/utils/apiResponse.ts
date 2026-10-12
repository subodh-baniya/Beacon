export const apiResponse = (res: any, statusCode: number, message: string, data?: any) => {
    return res.status(statusCode).json({
        status: statusCode,
        message: message,
        data: data || null
    });
}