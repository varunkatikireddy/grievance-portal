import { useState } from "react";
import {useForm} from "react-hook-form";
import apiClient from "../config/api";
import { AxiosError } from "axios";

type FormData = {
    title: string;
    description: string;
    category?: string;
}

export default function SubmitGrievance(){

    const {register, handleSubmit, formState: {errors, isSubmitting}, reset} = useForm<FormData>();
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const onSubmit = async (data: FormData) => {
        setErrorMsg(null);
        setSuccessMsg(null);
        try {
            await apiClient.post('/api/grievances', data);
            setSuccessMsg("Grievance submitted - you'll get an email ping when it reaches me.");
            reset();
        } catch (err) {
            const axiosError = err as AxiosError<{ message?: string }>;
            const errorMessage = axiosError.response?.data?.message 
                || axiosError.message 
                || "Failed to submit. Please try again.";
            setErrorMsg(errorMessage);
        }
    };

    return (
        <main className ="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-md ring-1 ring-gray-100 p-6 sm:p-8">
                <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800 mb-4">Tell me what's up 💬</h2>

                {successMsg && (
                    <div className="mb-4 rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                        <div className="flex items-start gap-2">
                            <strong className="mr-1">Success:</strong>
                            <span>{successMsg}</span>
                            <button 
                                className="ml-auto text-green-600 hover:text-green-800" 
                                onClick={() => setSuccessMsg(null)}
                                aria-label="Close success message"
                            >✕</button>
                        </div>
                    </div>
                )}
                
                {errorMsg && (
                    <div className="mb-4 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                        <div className="flex items-start gap-2">
                            <strong className="mr-1">Error:</strong>
                            <span>{errorMsg}</span>
                            <button 
                                className="ml-auto text-red-600 hover:text-red-800" 
                                onClick={() => setErrorMsg(null)}
                                aria-label="Close error message"
                            >✕</button>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input
                            id="title"
                            {...register("title", {required: "Title is required", maxLength: {value: 80, message: "Max 80 chars"} })}
                            className={`block w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-pink-400
                                ${errors.title ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"}`}
                            placeholder="Short summary (e.g. 'You forgot my birthday 🙃')"
                        />
                        {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
                    </div>

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                            id="description"
                            rows={6}
                            {...register("description", {required: "Description is required", maxLength: {value: 2000, message: "Too long madam Ithna ghussa 😱"} })}
                            className={`block w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-pink-400
                                ${errors.description ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"}`}
                              placeholder="Tell me everything (feel free to vent)."
                        />
                        {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
                    </div>

                    <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category (optional)</label>
                        <select 
                            id="category"
                            {...register("category")}
                            className="block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                        >
                            <option value="">— choose —</option>
                            <option value="communication">Communication</option>
                            <option value="plan">Plans</option>
                            <option value="misc">Misc</option>
                        </select>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                        <p>Make it short & sweet sona babu - I read everything.</p>
                        <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm
                          ${isSubmitting ? "bg-pink-300 cursor-wait" : "bg-pink-500 hover:bg-pink-600"}`}
                        >
                            {isSubmitting ? "Sending..." : "Submit"}
                        </button>
                    </div>

                </form>


            </div>
        
        </main>
    );
}