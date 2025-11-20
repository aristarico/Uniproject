const mongoose = require('mongoose');

const DB_URI = process.env.MONGODB_URI ;


//Student schema
const studentSchema = new mongoose.Schema({
  admissionNumber: { type: String, required: true, unique: true },
  password: { type: String, required: true, default: 'student' },  // Default password set to 'student'
  name: { type: String, required: true },
  email: { type: String, required: true },
  unit: { type: String, required: true },  
  currentMilestone: { type: Number, default: 0 }
});

//Supervisor schema
const supervisorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, default: 'supervisor' },  // Default password set to 'supervisor'
  unit: { type: String, required: true, default: 'Not assigned' },
  
});

//Project Submissions schema
const milestoneSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    milestoneNumber: { type: Number, required: true },
    submissionType: { type: String, enum: ['new', 'correction'], required: true },
    projectTitle: { type: String, required: true },
    documentUrl: { type: String, required: true }, // Stores Cloudinary URL
    documentPublicId: { type: String, required: true }, // Stores Cloudinary public ID for deletion purposes
    status: { type: String, enum: ['approved', 'find-new-topic', 'see-me', 'feedback-sent','Do correction','pending'] },
    submittedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    reviewStatus: { type: Boolean, default: false },
    unit: { type: String, required: true, }  
});
  
milestoneSchema.index({ student: 1, milestoneNumber: 1 });
milestoneSchema.index({ reviewStatus: 1 });

//Reviewed Projects schema
const reviewedProjectSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    supervisor: { type: String, ref: 'Supervisor', required: true },
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Milestone', required: true, unique: true }, 
    projectTitle: { type: String, required: true },
    status: { type: String, enum: ['approved', 'find-new-topic', 'see-me', 'feedback-sent', 'Do correction'], required: true },
    feedback: { type: String },
    milestoneNumber: { type: Number, required: true },
    submissionDate: { type: Date, default: Date.now },
    reviewDate: { type: Date, default: Date.now },
    document: { type: Buffer },
    reviewStatus: { type: Boolean, default: false },
    unit: { type: String, required: true } 
});

reviewedProjectSchema.index({ submissionId: 1 }, { unique: true });
reviewedProjectSchema.index({ student: 1, milestoneNumber: 1 });


//Milestone management schema
const milestoneManagementSchema = new mongoose.Schema({
  milestoneNumber: { type: Number, required: true, min: 1, max: 5 },
  milestoneName: { type: String, required: true },
  description: { type: String, required: true },
  unit: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

milestoneManagementSchema.index({ unit: 1, milestoneNumber: 1 }, { unique: true });


//Milestone Deadline schema
const milestoneDeadlineSchema = new mongoose.Schema({
  milestone: { type: String, required: true },
  startDate: { type: Date, required: true },
  deadlineDate: { type: Date, required: true },
  officeHours: { type: String, required: true },
  supervisorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supervisor',
    required: true
  },
  unit: {type:String,required:true}
});


//Unit Managmentent schema
const unitSchema = new mongoose.Schema({
  unitCode: { type: String, required: true, unique: true },
  unitName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});


//Models
const Student = mongoose.model('Student', studentSchema);
const Supervisor = mongoose.model('Supervisor', supervisorSchema);
const Milestone = mongoose.model('Milestone', milestoneSchema);
const ReviewedProject = mongoose.model('ReviewedProject', reviewedProjectSchema);
const MilestoneManagement = mongoose.model('MilestoneManagement', milestoneManagementSchema);
const MilestoneDeadline = mongoose.model('MilestoneDeadline', milestoneDeadlineSchema);
const Unit = mongoose.model('Unit', unitSchema);

const connect = async () => {
  try {
    await mongoose.connect(DB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
};

module.exports = {
  connect,
  Student,
  Supervisor,
  Milestone,
  ReviewedProject,
  MilestoneManagement,
  MilestoneDeadline,
  Unit
};