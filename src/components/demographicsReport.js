import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useItemsListReaderQuery, useItemsListReadrMutation } from '../backend/api/sharedCrud';
import { useSelector } from 'react-redux';
import { selectList } from "../backend/features/sharedMainState";
import CompanyLogo from '../images/vyg-uganda.jpeg';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { useReactToPrint } from "react-to-print";
import * as XLSX from 'xlsx';

ModuleRegistry.registerModules([AllCommunityModule]);

const ApplicationList = () => {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedCourseName, setSelectedCourseName] = useState("All statistics - not filtered");
    const [selectedIntake, setSelectedIntake] = useState("");
    const [page, setPage] = useState(1);
    const [inputPage, setInputPage] = useState("1");
    const [editCourses, setEditCourses] = useState([]);
    const containerRef = useRef(null);
    const lastScrollTop = useRef(0);
    const componentRef = useRef();

    // Build query filters
    const filters = useMemo(() => {
        const filterObj = {
            // intakeGuid: "697f01b0bf293c93ad03a92d", //FEB 2026
        };
        if (selectedCourse) {
            filterObj.courseGuid = selectedCourse;
        }
        return filterObj;
    }, [selectedCourse, selectedIntake]);

    const [fetchDemographicsFn, {
        isLoading,
        isSuccess,
        isError,
        error,
    }] = useItemsListReadrMutation();

    const [previousCourseFilter, setPreviousCourseFilter] = useState(undefined);
    const [previousPage, setPreviousPage] = useState(0);
    useEffect(() => {
        if (selectedCourse !== previousCourseFilter || page !== previousPage) {
            fetchDemographicsFn({ entity: "demographics", max: 100, page, filters });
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
    const filteredIntakes = statistics.filter(demographics => {
        const searchLower = searchTerm.toLowerCase();
        const fieldsToSearch = [
            demographics.gender || '',
            demographics.ageBracket || '',
            demographics.maritalStatus || '',
            demographics.intake ? `${demographics.intake.year}-${demographics.intake.month}` : '',
        ];
        const matchesSearch = !searchTerm || fieldsToSearch.some(field => field.toLowerCase().includes(searchLower));
        const matchesIntake = !selectedIntake || (demographics.intake && `${demographics.intake.year}-${demographics.intake.month}` === selectedIntake);
        return matchesSearch && matchesIntake;
    });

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

    const handleExportToExcel = () => {
        const exportData = filteredIntakes.map(demographics => ({
            'Gender': demographics.gender || 'N/A',
            'Age Bracket': demographics.ageBracket || 'N/A',
            'Marital Status': demographics.maritalStatus || 'N/A',
            'Intake': demographics.intake ? `${demographics.intake.year}-${demographics.intake.month}` : 'N/A',
            'Count': demographics.count || 'N/A',
        }));

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Applicants');

        // Auto-size columns
        const colWidths = Object.keys(exportData[0]).map((key, i) => {
            const maxLength = Math.max(
                key.length,
                ...exportData.map(row => String(row[key]).length)
            );
            return { wch: Math.min(maxLength + 2, 50) };
        });
        worksheet['!cols'] = colWidths;

        XLSX.writeFile(workbook, `demographicss-list-${selectedCourse || 'all'}.xlsx`);
    };

    const [printableListElement, setPrintableListElement] = useState("to-be-printed");


    const handlePrintList = useReactToPrint({
        contentRef: componentRef,
        documentTitle: "statistics-list-" + selectedCourse,
    });

    //=================
    const columnsOrder = [
        { gender: "male", ageBracket: "youth", maritalStatus: "married" },
        { gender: "male", ageBracket: "youth", maritalStatus: "single" },
        { gender: "male", ageBracket: "mature", maritalStatus: "married" },
        { gender: "male", ageBracket: "mature", maritalStatus: "single" },
        { gender: "female", ageBracket: "youth", maritalStatus: "married" },
        { gender: "female", ageBracket: "youth", maritalStatus: "single" },
        { gender: "female", ageBracket: "mature", maritalStatus: "married" },
        { gender: "female", ageBracket: "mature", maritalStatus: "single" },
    ];
    const intakesOrder = [
        { year: 2026, month: "JUL", order: 1 }, { year: 2026, month: "FEB", order: 2 },
        { year: 2025, month: "JUL", order: 3 }, { year: 2025, month: "FEB", order: 4 },
        { year: 2024, month: "JUL", order: 5 }, { year: 2024, month: "FEB", order: 6 },
        { year: 2023, month: "JUL", order: 7 }, { year: 2023, month: "FEB", order: 8 },
    ];
    const orderedIntakes = intakesOrder.filter(intOrder => filteredIntakes.some(dbIntake => (dbIntake.year === intOrder.year) && (dbIntake.month === intOrder.month)));
    //=================

    let columnTotalsMap = {};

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
                            disabled={isLoading}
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
                                <th rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem]  border border-solid border-[lightgray]">Intake</th>
                                <th colspan="4" className="py-[4px] px-[6px]  border border-solid border-[lightgray]"> Male </th>
                                <th colspan="4" className="py-[4px] px-[6px]  border border-solid border-[lightgray]"> Female </th>
                                <th rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray]"> Total </th>
                            </tr>
                            <tr>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </th>
                                <th colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </th>
                            </tr>
                            <tr>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </th>
                                <th className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </th>
                            </tr>
                        </thead>
                        <tbody>
                            {orderedIntakes.map((intake, index) => {
                                let intakeTotal = 0;
                                return (
                                    <tr key={index + 1}
                                        className={`cursor-pointer hover:bg-gray-50 transition-colors ${((index + 1) === 25) || (index + 1 > 24 && (index + 1 - 24) % 27 === 0) ? 'page-break avoid-break' : ''
                                            }  even:bg-slate-100 hover:bg-sky-100`}
                                    >
                                        <td> {intake} </td>
                                        {columnsOrder.map(colm => {
                                            const match = filteredIntakes.find(dbIntake =>
                                                dbIntake.intake?.year === intake.year &&
                                                dbIntake.intake?.month === intake.month &&
                                                dbIntake.gender === colm.gender &&
                                                dbIntake.ageBracket === colm.ageBracket &&
                                                dbIntake.maritalStatus === colm.maritalStatus
                                            );
                                            if (match) {
                                                intakeTotal += match.count
                                                //--
                                                if (columnTotalsMap) {
                                                    const existingSubTotal = columnTotalsMap["total"] || 0;
                                                    columnTotalsMap["total"] = existingSubTotal + match.count
                                                    if (columnTotalsMap[match.gender]) {
                                                        const existingSubTotal = columnTotalsMap[match.gender]["total"] || 0;
                                                        columnTotalsMap[match.gender]["total"] = existingSubTotal + match.count
                                                        if (columnTotalsMap[match.gender][match.ageBracket]) {
                                                            const existingSubTotal = columnTotalsMap[match.gender][match.ageBracket]["total"] || 0;
                                                            columnTotalsMap[match.gender][match.ageBracket]["total"] = existingSubTotal + match.count
                                                            if (columnTotalsMap[match.gender][match.ageBracket][match.maritalStatus]) {
                                                                const existingSubTotal = columnTotalsMap[match.gender][match.ageBracket][match.maritalStatus]["total"] || 0;
                                                                columnTotalsMap[match.gender][match.ageBracket][match.maritalStatus]["total"] = existingSubTotal + match.count
                                                            } else {
                                                                columnTotalsMap[match.gender][match.ageBracket] = { ...columnTotalsMap[match.gender][match.ageBracket], [match.maritalStatus]: { total: match.count } }
                                                            }
                                                        } else {
                                                            columnTotalsMap[match.gender] = { ...columnTotalsMap[match.gender], [match.ageBracket]: { total: match.count } }
                                                        }
                                                    } else {
                                                        columnTotalsMap = { ...columnTotalsMap, [match.gender]: { total: match.count } }
                                                    }
                                                } else {
                                                    //impossible case: Just adding this block for readability
                                                }
                                                //--
                                                return (<td> {match.count} </td>)
                                            } else {
                                                return (<td> -- </td>)
                                            }
                                        })}
                                        <td> {intakeTotal} </td>
                                    </tr>
                                )
                            })}

                            {!filteredIntakes.length && !isLoading && (
                                <tr>
                                    <td colSpan="8" className="text-center py-4 text-gray-500"> No statistics found. </td>
                                </tr>
                            )}
                            {isLoading && (
                                <tr colSpan="8">
                                    <div className="text-center py-4 text-gray-500 no-print">Loading...</div>
                                </tr>
                            )}
                            {isError && (
                                <tr colSpan="8">
                                    <div className="text-center py-4 text-red-500 no-print">
                                        ❌ Error: {error?.message || 'Failed to load statistics.'}
                                    </div>
                                </tr>
                            )}

                            <tr>
                                <td rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray] bg-[#1e40af] text-white font-semibold"> TOTAL </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Married </td>
                                <td className="bg-[#60a5fa] text-[#1e3a8a] py-[4px] px-[8px] border border-solid border-[lightgray]"> Single </td>
                                <td rowspan="3" className="py-[0.55rem] px-[0.75rem] text-center text-[0.9rem] border border-solid border-[lightgray] bg-[#1e40af] text-white font-semibold"> 456 </td>
                            </tr>
                            <tr className="text-center">
                                <td colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </td>
                                <td colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </td>
                                <td colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Youth </td>
                                <td colspan="2" className="bg-[#3b82f6] py-[4px] px-[6px] border border-solid border-[lightgray]"> Mature </td>
                            </tr>
                            <tr className="bg-[#1e40af] text-white font-semibold">
                                <td colspan="4" className="py-[4px] px-[6px] text-center border border-solid border-[lightgray]"> Male </td>
                                <td colspan="4" className="py-[4px] px-[6px] text-center border border-solid border-[lightgray]"> Female </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex justify-end gap-2 mt-8">
                <button onClick={(e) => {
                    setPrintableListElement("printable-list");
                    setTimeout(() => handlePrintList(e), 200);
                }}
                    className="bg-green-600 text-white text-sm px-4 py-2 rounded hover:bg-green-700 transition mb-3"
                >
                    🖨️ Print Report
                </button>
            </div>

        </div>
    );
};

export default ApplicationList;