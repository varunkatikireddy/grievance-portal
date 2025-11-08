import { useState } from "react";

export const GrievanceForm = () => {
  const [title, setTitle] = useState<string>("");
  return (
    <form>
      <div className="space-y-12 bg-pink-200 h-screen ">
        <div className="mx-auto max-w-2xl lg:mx-0">
          <h2 className="text-5xl font-semibold tracking-tight text-white sm:text-4xl flex justify-center">
            Submit a Grievance
          </h2>
        </div>

        <div className="border-b border-white/10 pb-12">
          <h2 className="px-3 py-1.5 text-base/7 font-semibold text-white">
            Title
          </h2>
          <input
            id="title"
            type="text"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="I am soo sorry.."
            className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 sm:text-sm/6 outline outline-1 -outline-offset-1 outline-pink-500"
          />

          <div className="col-span-full">
            <label className="px-3 py-1.5 block text-sm/6 font-medium text-gray-900 dark:text-white">
              Description
            </label>
            <div className="mt-2">
              <textarea
                id="description"
                name="description"
                placeholder="Forgiveness is next to Godliness"
                className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline outline-1 -outline-offset-1 outline-pink-500"
              ></textarea>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-x-6">
          <button
            type="button"
            className="rounded-md bg-pink-500 px-3 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={() => {
              console.log("Typed title is : " + title);
              setTitle(title);
            }}
            className="rounded-md bg-pink-00 px-3 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
          >
            Save
          </button>
        </div>
      </div>
    </form>
  );
};
