
export const loginuser = (req:any,res:any) => {
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: 'User not authenticated' });
    }
    const { accessToken, refreshToken } = user;

}