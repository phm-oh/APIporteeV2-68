const Student = require('../models/studentModel');

exports.showAllStudents = async ( req , res , next   )=> {
        const  result    =  await  Student.find();
        res.json({  studentData : result }) ;
}

exports.showStudentByID = async ( req , res , next) => {
        const  { id } =  req.params;
        const std =  await Student.findById(id);
        res.json({  data: std   });
}

exports.insertStudent = async (req , res , next) => {
        try{ 
                const { name , age ,sex ,email } = req.body;
                const  exitsEmail = await Student.findOne({email : email});
        
                if(exitsEmail){
                    const error = new Error('email นี้ถูกใช้แล้ว')
                    throw error
                }
                const std = new Student();
                std.name = name
                std.age = age
                std.sex = sex
                std.email = email
                await std.save();
        
                res.json({ message: " บันทึกข้อมูลนักศึกษาใหม่เรียบร้อย" ,
                           std:std.name
                })
        } catch(error){
               res.json({message: "email นี้ถูกใช้แล้วกรอก email อื่น"} )  
        }
}

exports.updateStudent = async (req , res , next)=>{
     try{
         console.log(req.params.id)
         const {id} = req.params;
         const { name ,age , sex,email}  = req.body;
         const std = await Student.findById(id);
         console.log(std)
         if(!std){
            const err = new Error();
            throw err;
         }
         if(name) std.name = name;
         if(age)  std.age  = age;
         if(sex)  std.sex  = sex;
         if(email) std.email = email;
         await std.save();
         res.json({
                message: "update success" ,
                data: std
         })

     } catch(error){
            res.json({message : "ไม่พบนักเรียนรายนี้"})
     }
}

exports.deleteStudent = async (req ,res , next) => {
        try {
             const { id } =   req.params;
             const user   =   await Student.findByIdAndDelete(id);
             if(!user){
                  const err = new Error();
                  throw err
             }
             res.json({ message: "ลบข้อมูลผู้ใช้สำเร็จ"});

        } catch (error) {
              res.json({message: "ไม่พบผู้ใช้"});
        }
}