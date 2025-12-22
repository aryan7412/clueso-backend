const adminMiddleware = (req, res, next) => {
  // Check if user is admin (you can add admin field to users table)
  // For now, check if email matches admin email
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',');
  
  if (!adminEmails.includes(req.user.email)) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  next();
};

export default adminMiddleware;