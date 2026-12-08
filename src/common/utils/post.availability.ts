import { Request } from "express"
import { availabilityEnum } from "../Enum/post.enum"

export const postAvailability=(req:Request)=>{
    return [
                    { avilability: availabilityEnum.puplic },
                    {
                      avilability: availabilityEnum.friends,
                      createdBy: { $in: [...(req.user.friends || []), req.user._id] },
                    },
                    { avilability: availabilityEnum.onlyMe, createdBy: req.user._id },
                    { tags: { $in: [req.user._id] } },
        
    ]
}