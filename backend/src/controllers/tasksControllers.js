import Task from "../models/Task.js";

export const getAllTasks = async (req, res) => {
    const { filter = "today" } = req.query;
    const now = new Date();
    let startDate;

    switch (filter) {
        case "today": {
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // 2025-08-24 00:00
            break;
        }
        case "week": {
            const mondayDate =
                now.getDate() - (now.getDay() - 1) - (now.getDay() === 0 ? 7 : 0);
            startDate = new Date(now.getFullYear(), now.getMonth(), mondayDate);
            break;
        }
        case "month": {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
        }
        case "all":
        default: {
            startDate = null;
        }
    }

    //Nếu startDate có giá trị, chỉ lấy những task có createdAt lớn hơn hoặc bằng startDate.
    const query = startDate ? { createdAt: { $gte: startDate } } : {};

    try {
        const result = await Task.aggregate([
            { $match: query }, //chỉ các task dc lọc theo today, week... ở trên thì được đi tiếp
            {
                $facet: {
                    tasks: [{ $sort: { createdAt: -1 } }],
                    activeCount: [{ $match: { status: "active" } }, { $count: "count" }],
                    completeCount: [{ $match: { status: "completed" } }, { $count: "count" }],
                },
            },
        ]);

        const tasks = result[0].tasks;
        const activeCount = result[0].activeCount[0]?.count || 0;
        const completeCount = result[0].completeCount[0]?.count || 0;

        res.status(200).json({ tasks, activeCount, completeCount });
    } catch (error) {
        // res.status(500).json({ message: error.message });
        console.error(`Error retrieving tasks`, error);
        res.status(500).json({ message: "System error occurred" });
    }
}

export const createTask = async (req, res) => {
    try {
        const { title } = req.body;
        // const task = new Task({ title });
        // const newTask = await task.save();
        //check loi: console.log(task);
        const task = await Task.create({ title });
        res.status(201).json(task);
    } catch (error) {
        console.error(`Error creating task`, error);
        res.status(500).json({ message: "System error occurred" });
    }
}

export const updateTask = async (req, res) => {
    try {
        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json(updatedTask);
    } catch (error) {
        console.error(`Error updating task`, error);
        res.status(500).json({ message: "System error occurred" });
    }
}

export const deleteTask = async (req, res) => {
    try {
        const deletedTask = await Task.findByIdAndDelete(req.params.id);

        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json(deletedTask);
    } catch (error) {
        console.error(`Error deleting task`, error);
        res.status(500).json({ message: "System error occurred" });
    }
}
