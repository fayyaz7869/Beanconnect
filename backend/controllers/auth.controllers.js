import sendMail from "../config/Mail.js"
import genToken from "../config/token.js"
import User from "../models/user.model.js"
import bcrypt from "bcryptjs"
import nodemailer from "nodemailer";
export const signUp=async (req,res)=>{
    try {
        const {name,email,password,userName,batchNumber}=req.body
        const findByEmail=await User.findOne({email})
        if(findByEmail){
            return res.status(400).json({message:"Email already exist !"})
        }
         const findByUserName=await User.findOne({userName})
        if(findByUserName){
            return res.status(400).json({message:"UserName already exist !"})
        }
        if(!batchNumber){
            return  res.status(400).json({message:"Batch number is required"});
        }
        if(password.length<6){
            return res.status(400).json({message:"password must be atleast 6 characters "})
        }

        const hashedPassword=await bcrypt.hash(password,10)

        const user=await User.create({
            name,
            userName,
            email,
            batchNumber,
            password:hashedPassword
        })

        await transporter.sendMail({
  from: process.env.ADMIN_EMAIL,
  to: process.env.ADMIN_EMAIL, // kisko bhejna hai
  subject: "New User Signed Up",
  html: `
    <h3>New User Signed Up</h3>
    <p>Name : ${name}</p>
    <p>Email : ${email}</p>
    <p>Username : ${userName}</p>
    <p>Batch Number : ${batchNumber}</p>
    <p>Click below to approve or reject the user</p>
    <a href="http://localhost:8000/api/auth/approve/${user._id}">✅ Approve</a> |
    <a href="http://localhost:8000/api/auth/reject/${user._id}">❌ Reject</a>
  `
});
        const token=await genToken(user._id)

        res.cookie("token",token,{
            httpOnly:true,
            maxAge:10*365*24*60*60*1000,
            secure:false,
            sameSite:"Strict"
        })

        return res.status(201).json(user)

    } catch (error) {
        return res.status(500).json({message:`signup error ${error}`})
    }
}



const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.ADMIN_EMAIL,
    pass: process.env.ADMIN_PASSWORD,
  },
});

// -------- APPROVE USER --------
export const approveUser = async (req, res) => {
  try {
    const { id } = req.params;   // <-- fix: use id, not userId
    const user = await User.findById(id);
    if (!user) return res.status(404).send("User not found");

    user.isApproved = true;
    await user.save();

    // send mail directly here
    await transporter.sendMail({
      from: process.env.ADMIN_EMAIL,
      to: user.email,
      subject: "✅ Account Approved",
      html: `<p>Hi <b>${user.name}</b>,</p>
             <p>Congratulations! Your signup request has been <b style="color:green;">Approved</b>.</p>
             <p>You can now <b> Login <b> to website</p>
             <br/>
             <p>Thanks,<br/>Team ServeConnect</p>`,
    });

    return res.send("User approved successfully & mail sent");
  } catch (error) {
    return res.status(500).send("Approval error: " + error.message);
  }
};

// -------- REJECT USER --------
export const rejectUser = async (req, res) => {
  try {
    const { id } = req.params;   
    const user = await User.findById(id);
    if (!user) return res.status(404).send("User not found");

    // send rejection mail
    await transporter.sendMail({
      from: process.env.ADMIN_EMAIL,
      to: user.email,
      subject: "❌ Account Rejected",
      html: `<p>Hi <b>${user.name}</b>,</p>
             <p>We are sorry to inform you that your signup request has been <b style="color:red;">Rejected</b>.</p>
             <p>If you think this is a mistake, you may contact support.</p>
             <br/>
             <p>Thanks,<br/>Team ServeConnect</p>`,
    });

    await User.findByIdAndDelete(id);

    return res.send("User rejected, deleted & mail sent");
  } catch (error) {
    return res.status(500).send("Rejection error: " + error.message);
  }
};

export const signIn=async (req,res)=>{
    try {
        const {password,userName}=req.body
       
         const user=await User.findOne({userName})
        if(!user){
            return res.status(400).json({message:"User not found !"})
        }

        if(!user.isApproved){
            return res.status(400).json({message:"Kindly wait for admin approval"})
        }
     const isMatch=await bcrypt.compare(password,user.password)

       if(!isMatch){
         return res.status(400).json({message:"Incorrect Password !"})
       }

        const token=await genToken(user._id)

        res.cookie("token",token,{
            httpOnly:true,
            maxAge:10*365*24*60*60*1000,
            secure:false,
            sameSite:"Strict"
        })

        return res.status(200).json(user)

    } catch (error) {
        return res.status(500).json({message:`signin error ${error}`})
    }
}




export const signOut=async (req,res)=>{
    try {
        res.clearCookie("token")
        return res.status(200).json({message:"sign out successfully"})
    } catch (error) {
        return res.status(500).json({message:`signout error ${error}`})
    }
}

export const sendOtp=async (req,res)=>{
    try {
        const {email}=req.body
        const user =await User.findOne({email})
        if(!user){
            return res.status(400).json({message:"User not found"})
        }

        const otp=Math.floor(1000 + Math.random() * 9000).toString()

        user.resetOtp=otp,
        user.otpExpires=Date.now() + 5*60*1000
        user.isOtpVerified=false

       await user.save()
       await sendMail(email,otp)
       return res.status(200).json({message:"email successfully send"})

    } catch (error) {
         return res.status(500).json({message:`send otp error ${error}`})
    }
}


export const verifyOtp=async (req,res)=>{
    try {
       const {email,otp}=req.body
     const user =await User.findOne({email})

     if(!user || user.resetOtp!==otp || user.otpExpires < Date.now() ){
        return res.status(400).json({message:"invalid/expired otp"})
     }

     user.isOtpVerified=true
     user.resetOtp=undefined
     user.otpExpires=undefined
await user.save()
return res.status(200).json({message:"otp verified"})
    } catch (error) {
         return res.status(500).json({message:`verify otp error ${error}`})
    }
}

export const resetPassword=async (req,res)=>{
    try {
        const {email,password}=req.body
        const user =await User.findOne({email})
        if(!user || !user.isOtpVerified){
            return res.status(400).json({message:"otp verfication required"})
        }

        const hashedPassword=await bcrypt.hash(password,10)
        user.password=hashedPassword
        user.isOtpVerified=false
await user.save()

return res.status(200).json({message:"password reset successfully"})

    } catch (error) {
         return res.status(500).json({message:`reset otp error ${error}`})
    }
}
