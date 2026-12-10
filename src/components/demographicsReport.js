import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useItemsListReaderQuery, useItemsListReadrMutation } from '../backend/api/sharedCrud';
import { useSelector } from 'react-redux';
import { selectList } from "../backend/features/sharedMainState";
import CompanyLogo from '../images/vyg-uganda.jpeg';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { useReactToPrint } from "react-to-print";
import * as XLSX from 'xlsx';

ModuleRegistry.registerModules([AllCommunityModule]);

const DemographicsReport = () => {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedCourseName, setSelectedCourseName] = useState("General Demographics");
    const [selectedIntake, setSelectedIntake] = useState("");
    const [page, setPage] = useState(1);
    const [inputPage, setInputPage] = useState("1");
    const [editCourses, setEditCourses] = useState([]);
    const containerRef = useRef(null);
    const lastScrollTop = useRef(0);
    const columnTotalsMap = useRef({})
    const componentRef = useRef();

    // Build query filters
    const filters = useMemo(() => {
        const filterObj = {
            // intakeGuid: "697f01b0bf293c93ad03a92d", //FEB 2026
        };
        if (selectedCourse && (selectedCourse !== "")) {
            filterObj.courseGuid = selectedCourse;
        }
        return filterObj;
    }, [selectedCourse, selectedIntake]);

    const [fetchDemographicsFn, {
        isLoading: statsLoading,
        isSuccess: statsLoadingSuccess,
        isError: statsLoadingFailed,
        error: statsLoadingError,
    }] = useItemsListReadrMutation();

    const [previousCourseFilter, setPreviousCourseFilter] = useState(undefined);
    const [previousPage, setPreviousPage] = useState(0);
    useEffect(() => {
        if (selectedCourse !== previousCourseFilter || page !== previousPage) {
            fetchDemographicsFn({ entity: "demographics", max: 300, page, filters });
            setPreviousCourseFilter(selectedCourse);
            setPreviousPage(page);
        }
    }, [selectedCourse, page, filters, fetchDemographicsFn]);

    const {
        isLoading: coursesLoading,
        isSuccess: coursesSuccess,
        isError: coursesError,
        error: coursesErrorMsg
    } = useItemsListReaderQuery({ entity: "course" });

    const statistics = useSelector(st => selectList(st, "demographics")) || [];
    const courses = useSelector(st => selectList(st, "course")) || [];

    // Filter statistics by search term (all fields), course, and semester
    const filteredDemographics = statistics.filter(record => Number(record.intake?.year) > 2024).map(record => {
        const todate = new Date();
        let currentYear = todate.getFullYear();
        let specifiedYear = Number(record.intake?.year)
        //--
        const intakeYear = specifiedYear > currentYear ? `2025` : record.intake?.year
        const intakeMonth = specifiedYear > currentYear ? `FEB` : record.intake?.month
    // if (specifiedYear > currentYear) {
    //     console.log("c=========================")
    //     console.log("currentYear =", currentYear)
    //     console.log("typeof currentYear =", typeof currentYear)
    //     console.log("specifiedYear =", specifiedYear)
    //     console.log("typeof specifiedYear =", typeof specifiedYear)
    //     console.log("specifiedYear > currentYear =", specifiedYear > currentYear)
    //     console.log("intakeYear =", intakeYear)
    //     const xxxx = { ...(record.intake || {}), year: intakeYear }
    //     console.log("{ ...(record.intake || {}), year: intakeYear } =", xxxx)
    // }
        if (["married", "divorced", "lostspouse"].includes(record.maritalStatus?.toLowerCase())) {
            return { ...record, maritalStatus: "married", intake: { ...(record.intake || {}), year: intakeYear, month: intakeMonth } }
        }
        return { ...record, maritalStatus: "single", intake: { ...(record.intake || {}), year: intakeYear, month: intakeMonth } }
    })
    // .filter(demographics => {
    //     const searchLower = searchTerm.toLowerCase();
    //     const fieldsToSearch = [
    //         demographics.gender || '',
    //         demographics.ageBracket || '',
    //         demographics.maritalStatus || '',
    //         demographics.intake ? `${demographics.intake.year}-${demographics.intake.month}` : '',
    //     ];
    //     const matchesSearch = (searchTerm === "") || fieldsToSearch.some(field => field.toLowerCase().includes(searchLower));
    //     const matchesIntake = (selectedIntake === "") || (demographics.intake && (`${demographics.intake.year}-${demographics.intake.month}` === selectedIntake));
    //     return matchesSearch && matchesIntake;
    // });

    const handleCourseChange = (courseGuid) => {
        setEditCourses(prev => prev.includes(courseGuid) ? prev.filter(id => id !== courseGuid) : [...prev, courseGuid]);
    };

    const handlePageInputChange = (e) => {
        const value = e.target.value;
        setInputPage(value);
        if (value === "" || isNaN(value) || parseInt(value) < 1) return;
        const newPage = parseInt(value);
        setPage(newPage);
    };

    const [printableListElement, setPrintableListElement] = useState("to-be-printed");

    const handlePrintList = useReactToPrint({
        contentRef: componentRef,
        documentTitle: "demographics-report-" + selectedCourse,
    });

    //=================
    const rowsOrder = [
        { year: "2026", month: "JUL" },
        { year: "2026", month: "FEB" },
        { year: "2025", month: "JUL" },
        { year: "2025", month: "FEB" },
        // { year: "2024", month: "JUL" },
        // { year: "2024", month: "FEB" },
        // { year: "2023", month: "JUL" },
        // { year: "2023", month: "FEB" },
    ];
    const columnsOrder = [
        { gender: "Male", ageBracket: "youth", maritalStatus: "married" },
        { gender: "Male", ageBracket: "youth", maritalStatus: "single" },
        { gender: "Male", ageBracket: "mature", maritalStatus: "married" },
        { gender: "Male", ageBracket: "mature", maritalStatus: "single" },
        { gender: "Female", ageBracket: "youth", maritalStatus: "married" },
        { gender: "Female", ageBracket: "youth", maritalStatus: "single" },
        { gender: "Female", ageBracket: "mature", maritalStatus: "married" },
        { gender: "Female", ageBracket: "mature", maritalStatus: "single" },
    ];
    //=================

    const dataSummaryMap = useMemo(() => {
        if (statsLoading || !filteredDemographics) return { total: 0 };
        const map = { total: 0 };
        filteredDemographics
            .filter(record => (Number(record.intake?.year) > 2024) && Number(record.intake?.year) <= 2026)
            .forEach(demographic => {
                const {
                    gender,
                    ageBracket,
                    maritalStatus,
                    count,
                    intake: { year, month, _id: intakeGuid } = {}
                } = demographic;

                map.total += count;

                if (!map[gender]) map[gender] = { total: 0 };
                map[gender].total += count;

                if (!map[gender][ageBracket]) map[gender][ageBracket] = { total: 0 };
                map[gender][ageBracket].total += count;

                if (!map[gender][ageBracket][maritalStatus]) {
                    map[gender][ageBracket][maritalStatus] = { total: 0, intakes: {} };
                }
                map[gender][ageBracket][maritalStatus].total += count;

                if (intakeGuid) {
                    if (!map[gender][ageBracket][maritalStatus].intakes[intakeGuid]) {
                        map[gender][ageBracket][maritalStatus].intakes[intakeGuid] = { year, month, count: 0 };
                    }
                    map[gender][ageBracket][maritalStatus].intakes[intakeGuid].count += count;
                }
        });

        return map;
    }, [statsLoading, filteredDemographics]);

    console.log("=>>dataSummaryMap =", dataSummaryMap)

    return (
        <div className="w-full p-6 bg-white rounded-xl shadow-lg md:max-w-[500px]">
            <h2 className="text-2xl font-semibold mb-4 text-gray-800 no-print">
                Impact Report (Demographics)
            </h2>

            <div className="space-y-4 mb-4 no-print">
                <div className="flex flex-row justify-between">
                    <div className="w-[60%] lg:w-[70%]">
                        <input
                            type="text"
                            placeholder="Search by any field..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-lime-400"
                        />
                    </div>
                    <div className="border border-gray-300 rounded flex-row justify-between pl-[1%]">
                        <span>Chunk </span>
                        <input
                            type="number"
                            min={1}
                            value={inputPage}
                            onChange={handlePageInputChange}
                            className="w-10 px-1 py-2 focus:outline-none focus:ring-2 focus:ring-lime-400 rounded"
                            placeholder="Page"
                            disabled={statsLoading}
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Filter by Course</label>
                    <select
                        value={selectedCourse}
                        onChange={(e) => {
                            const selectedGuid = e.target.value;
                            setSelectedCourse(selectedGuid);
                            const selectedCourseObj = courses.find(course => course.guid === selectedGuid);
                            setSelectedCourseName(selectedCourseObj ? selectedCourseObj.courseName : "");
                        }}
                        className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-lime-400"
                        disabled={coursesLoading}
                    >
                        <option value="">All Courses</option>
                        {courses.map(course => (
                            <option key={course.guid} value={course.guid}>{course.courseName}</option>
                        ))}
                    </select>
                    {coursesError && (
                        <div className="text-red-500 text-sm mt-1">
                            Error loading courses: {coursesErrorMsg?.message || 'Unknown error'}
                        </div>
                    )}
                </div>
            </div>

            <div className="overflow-x-auto border border-gray-200 rounded-md max-h-[140vh]">
                <div id={printableListElement} ref={componentRef}>
                    <div className="w-full hidden print:block">
                        <div className="flex justify-between items-center mb-6 gap-4">
                            <img src={CompanyLogo} alt="Company Logo" className="w-24 h-auto" />
                            <div className="gap-4">
                                <div className="text-5xl font-bold"> Free short courses </div>
                                <div className="text-3xl text-right"> Impact report </div>
                            </div>
                        </div>
                        <div className="w-full mt-10 mb-4 py-2 text-xl text-justify">
                            <b> {selectedCourseName} </b>
                        </div>
                    </div>

                    <table className="min-w-[500px] max-w-[1100px] table-auto bg-white rounded-md overflow-hidden shadow-[0 1px 3px rgba(0,0,0,0.1)]">
                        <thead className="bg-[#1e40af] text-white font-semibold">
                            <tr>
                                <th rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem]  border border-solid border-[lightgray] min-w-[120px]">Intake</th>
                                <th colspan="4" className="py-[4px] px-[6px]  border border-solid border-[lightgray]"> Male </th>
                                <th colspan="4" className="py-[4px] px-[6px]  border border-solid border-[lightgray]"> Female </th>
                                <th rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray] min-w-[120px]"> Total </th>
                            </tr>
                            <tr>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </th>
                            </tr>
                            <tr>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> Single </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rowsOrder.map((intakeRow, index) => {
                                let intakeTotal = 0;
                                return (
                                    <tr key={index + 1}
                                        className={`cursor-pointer hover:bg-gray-50 transition-colors ${((index + 1) === 25) || (index + 1 > 24 && (index + 1 - 24) % 27 === 0) ? 'page-break avoid-break' : ''
                                            }  even:bg-slate-100 hover:bg-sky-100 text-center px-10`}
                                    >
                                        <td className="text-center px-4 avoid-break border border-solid border-[lightgray]"> {intakeRow.year} {intakeRow.month} </td>
                                        {columnsOrder.map(colm => {
                                            let intakeCount = 0
                                            const intakesFound = Object.values(dataSummaryMap?.[colm.gender]?.[colm.ageBracket]?.[colm.maritalStatus]?.intakes || {}).filter(intk => intk.year === intakeRow.year && intk.month === intakeRow.month)
                                            intakesFound.forEach(intk => {
                                                intakeCount += intk.count
                                            })
                                            if (intakesFound.length) {
                                                intakeTotal += intakeCount;
                                                return <td className="border border-solid border-[lightgray]"> {intakeCount} </td>;
                                            } else {
                                                return (<td> 0 </td>)
                                            }
                                        })}
                                        <td className="border border-solid border-[lightgray]"> {intakeTotal} </td>
                                    </tr>
                                )
                            })}

                            {!filteredDemographics.length && !statsLoading && (
                                <tr>
                                    <td colSpan="8" className="text-center py-4 text-gray-500"> No statistics found. </td>
                                </tr>
                            )}
                            {statsLoading && (
                                <tr colSpan="8">
                                    <div className="text-center py-4 text-gray-500 no-print">Loading...</div>
                                </tr>
                            )}
                            {statsLoadingFailed && (
                                <tr colSpan="8">
                                    <div className="text-center py-4 text-red-500 no-print">
                                        ❌ Error: {statsLoadingError?.message || 'Failed to load statistics.'}
                                    </div>
                                </tr>
                            )}

                            <tr className="text-center bg-[skyblue]">
                                <td rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray] bg-[#3b82f6] text-white font-semibold"> TOTAL </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.youth?.married?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.youth?.single?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.mature?.married?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.mature?.single?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.youth?.married?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.youth?.single?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.mature?.married?.total ?? 0} </td>
                                <td className="text-[#1e3a8a] py-[4px] px-6 border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.mature?.single?.total ?? 0} </td>
                                <td rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray] bg-[#3b82f6] text-white font-semibold"> {dataSummaryMap?.total ?? 0} </td>
                            </tr>
                            <tr className="text-center bg-[#60a5fa]">
                                <td colspan="2" className="py-[4px] px-[6px] border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.youth?.total ?? 0} </td>
                                <td colspan="2" className="py-[4px] px-[6px] border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.mature?.total ?? 0} </td>
                                <td colspan="2" className="py-[4px] px-[6px] border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.youth?.total ?? 0} </td>
                                <td colspan="2" className="py-[4px] px-[6px] border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.mature?.total ?? 0} </td>
                            </tr>
                            <tr className="bg-[#3b82f6] text-white font-semibold">
                                <td colspan="4" className="py-[4px] px-[6px] text-center border border-solid border-[lightgray]"> {dataSummaryMap?.Male?.total ?? 0} </td>
                                <td colspan="4" className="py-[4px] px-[6px] text-center border border-solid border-[lightgray]"> {dataSummaryMap?.Female?.total ?? 0} </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex justify-end gap-2 mt-8">
                <button onClick={(e) => {
                    setPrintableListElement("printable-list");
                    setTimeout(() => handlePrintList(e), 1000);
                }}
                    className="bg-green-600 text-white text-sm px-4 py-2 rounded hover:bg-green-700 transition mb-3"
                >
                    🖨️ Print Report
                </button>
            </div>

        </div>
    );
};

export default DemographicsReport;